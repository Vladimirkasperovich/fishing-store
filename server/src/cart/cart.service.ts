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
    await this.prismaService.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: dto.productId } });

      if (!product) {
        throw new NotFoundException("Продукт не найден");
      }

      const cart = await tx.cart.upsert({
        where: { userId },
        create: { userId },
        update: {},
      });

      const cartItem = await tx.cartItem.findUnique({
        where: { cartId_productId: { cartId: cart.id, productId: product.id } },
      });

      const newQuantity = (cartItem?.quantity ?? 0) + dto.quantity;

      if (newQuantity > product.quantity) {
        throw new BadRequestException("Недостаточно товара на складе");
      }

      if (cartItem) {
        await this.updateCartItemQuantity(cart.id, product.id, product.quantity, dto.quantity, tx);
        return;
      }

      await tx.cartItem.create({
        data: { productId: product.id, cartId: cart.id, quantity: dto.quantity },
      });
    });
  }

  private async updateCartItemQuantity(
    cartId: string,
    productId: string,
    productQuantity: number,
    dtoQuantity: number,
    tx: Prisma.TransactionClient,
  ): Promise<void> {
    const result = await tx.cartItem.updateMany({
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
