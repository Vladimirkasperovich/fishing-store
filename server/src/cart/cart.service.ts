import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class CartService {
  constructor(private readonly prismaService: PrismaService) {}

  async getCart(userId: string) {
    const cart = await this.prismaService.cart.findUnique({
      where: { userId },
      include: { items: true },
    });

    const totalPrice = cart?.items.map((item) => item.productId);
    console.log(totalPrice);

    return { ...cart, totalPrice: 1500 };
  }
}
