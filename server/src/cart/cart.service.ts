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
import { SetCartItemQuantityDto } from "./dto/set-cart-item-quantity.dto.js";

@Injectable()
export class CartService {
  constructor(private readonly prismaService: PrismaService) {}

  async getCart(userId: string, tx?: Prisma.TransactionClient): Promise<CartPublic> {
    const client = tx ?? this.prismaService;
    const cart = await client.cart.findUnique({
      where: { userId },
      select: {
        id: true,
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
                isActive: true,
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

    const totalPrice = cart.items.reduce((acc, cur) => {
      if (cur.product.isActive) {
        return acc.plus(cur.product.price.mul(cur.quantity));
      }
      return acc;
    }, new Prisma.Decimal(0));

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

  async addItem(dto: AddCartItemDto, userId: string): Promise<CartPublic> {
    await this.prismaService.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: dto.productId } });

      if (!product) {
        throw new NotFoundException("Продукт не найден");
      }

      if (!product.isActive) {
        throw new ConflictException("Товар больше недоступен");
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
        await this.incrementItemQuantity(cart.id, product.id, product.quantity, dto.quantity, tx);
        return;
      }

      await tx.cartItem.create({
        data: { productId: product.id, cartId: cart.id, quantity: dto.quantity },
      });
    });

    return this.getCart(userId);
  }

  async setItemQuantity(
    dto: SetCartItemQuantityDto,
    itemId: string,
    userId: string,
  ): Promise<CartPublic> {
    const cartItem = await this.prismaService.cartItem.findUnique({
      where: {
        id: itemId,
        cart: {
          userId,
        },
      },
      select: { product: { select: { quantity: true, isActive: true } } },
    });

    if (!cartItem) {
      throw new NotFoundException("Позиция не найдена");
    }

    if (!cartItem.product.isActive) {
      throw new ConflictException("Товар больше недоступен");
    }

    if (dto.quantity > cartItem.product.quantity) {
      throw new BadRequestException("Недостаточно товара на складе");
    }

    const result = await this.prismaService.cartItem.updateMany({
      where: {
        id: itemId,
        cart: { userId },
        product: {
          quantity: { gte: dto.quantity },
          isActive: true,
        },
      },
      data: {
        quantity: dto.quantity,
      },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        "Не удалось обновить количество. Данные корзины могли измениться",
      );
    }

    return this.getCart(userId);
  }

  async removeItem(itemId: string, userId: string): Promise<CartPublic> {
    const result = await this.prismaService.cartItem.deleteMany({
      where: {
        id: itemId,
        cart: {
          userId,
        },
      },
    });

    if (result.count === 0) {
      throw new NotFoundException("Позиция не найдена");
    }
    return this.getCart(userId);
  }

  async clearCart(userId: string, tx: Prisma.TransactionClient): Promise<void> {
    await tx.cartItem.deleteMany({ where: { cart: { userId } } });
  }

  private async incrementItemQuantity(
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
