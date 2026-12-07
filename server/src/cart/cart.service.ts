import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { Prisma } from "../generated/prisma/client.js";
import type { CartPublic } from "./types/cart-public.types.js";
import { AddCartItemDto } from "./dto/add-cart-item.dto.js";

@Injectable()
export class CartService {
  constructor(private readonly prismaService: PrismaService) {}

  async getCart(userId: string): Promise<CartPublic> {
    const cart = await this.prismaService.cart.findUnique({
      where: { userId },
      select: {
        items: {
          select: {
            id: true,
            quantity: true,
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                image: true,
              },
            },
          },
        },
      },
    });

    if (!cart) {
      return {
        items: [],
        totalPrice: "0",
      };
    }

    const totalPrice = cart.items.reduce(
      (acc, cur) => acc.plus(cur.product.price.mul(cur.quantity)),
      new Prisma.Decimal(0),
    );

    const items = cart.items.map((item) => ({
      ...item,
      product: {
        ...item.product,
        price: item.product.price.toString(),
      },
    }));

    return {
      items,
      totalPrice: totalPrice.toString(),
    };
  }

  async addItem(dto: AddCartItemDto, userId: string): Promise<void> {
    const product = await this.prismaService.product.findUnique({ where: { id: dto.productId } });

    if (!product) {
      throw new NotFoundException("Продукт не найден");
    }

    const cart = await this.prismaService.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });

    const cartItem = await this.prismaService.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId: product.id } },
    });

    const newQuantity = (cartItem?.quantity ?? 0) + dto.quantity;

    if (newQuantity > product.quantity) {
      throw new BadRequestException("Недостаточно товара на складе");
    }

    if (cartItem) {
      await this.updateCartItem(cart.id, product.id, product.quantity, dto.quantity);
      return;
    }

    try {
      await this.prismaService.cartItem.create({
        data: { productId: product.id, cartId: cart.id, quantity: dto.quantity },
      });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
        await this.updateCartItem(cart.id, product.id, product.quantity, dto.quantity);
        return;
      }
      throw e;
    }
  }

  private async updateCartItem(
    cartId: string,
    productId: string,
    productQuantity: number,
    dtoQuantity: number,
  ): Promise<void> {
    const result = await this.prismaService.cartItem.updateMany({
      where: { cartId, productId, quantity: { lte: productQuantity - dtoQuantity } },
      data: {
        quantity: {
          increment: dtoQuantity,
        },
      },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        "Не удалось добавить товар. Количество в корзине могло измениться",
      );
    }
  }
}
