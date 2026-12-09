import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateOrderDto } from "./dto/create-order.dto.js";
import { CartService } from "../cart/cart.service.js";
import { OrderItem, Prisma } from "../generated/prisma/client.js";
import { OrderPublic } from "./types/order-public.types.js";
import { randomUUID } from "node:crypto";
import { CartItemPublic } from "../cart/types/cart-public.types.js";

@Injectable()
export class OrderService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly cartService: CartService,
  ) {}

  async createOrder(dto: CreateOrderDto, userId: string): Promise<OrderPublic> {
    const { address, comment, paymentMethod } = dto;
    const cart = await this.cartService.getCart(userId);

    if (!cart.items.length) {
      throw new BadRequestException("Корзина пустая");
    }

    const hasUnavailableProducts = cart.items.some((item) => !item.product.isActive);

    if (hasUnavailableProducts) {
      throw new ConflictException("Один или несколько товаров в корзине больше недоступны");
    }

    const totalPrice = new Prisma.Decimal(cart.totalPrice);
    const order = await this.prismaService.order.create({
      data: {
        address,
        comment,
        paymentMethod,
        totalPrice,
        userId,
      },
    });

    const orderItems = cart.items.map((item) => ({
      id: randomUUID(),
      orderId: order.id,
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      price: new Prisma.Decimal(item.product.price),
    }));

    const orderItem = await this.prismaService.orderItem.createMany({
      data: orderItems,
    });

    const orderItemsPublic = orderItems.map((item) => ({ ...item, price: item.price.toString() }));
    await this.cartService.clearCart(userId);

    return {
      id: order.id,
      address: order.address,
      paymentMethod: order.paymentMethod,
      comment: order.comment,
      status: order.status,
      orderItems: orderItemsPublic,
      totalPrice: cart.totalPrice,
      createdAt: order.createdAt,
    };
  }

  private async createOrderItem(orderId: string, items: CartItemPublic[]): Promise<void> {
    const orderItems = items.map((item) => ({
      orderId: orderId,
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      price: new Prisma.Decimal(item.product.price),
    }));

    const orderItem = await this.prismaService.orderItem.createManyAndReturn({
      data: orderItems,
    });

    // return orderItem.
  }
}
