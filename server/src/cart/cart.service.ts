import { Injectable } from "@nestjs/common";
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

  async addItem(dto: AddCartItemDto, userId: string) {}
}
