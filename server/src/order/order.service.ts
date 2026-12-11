import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateOrderDto } from "./dto/create-order.dto.js";
import { CartService } from "../cart/cart.service.js";
import { Prisma } from "../generated/prisma/client.js";
import { CartItemPublic } from "../cart/types/cart-public.types.js";
import { OrderPublic } from "./types/order-public.types.js";
import { OrderItemPublic } from "./types/order-item-public.types.js";

@Injectable()
export class OrderService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly cartService: CartService,
  ) {}

  async createOrder(dto: CreateOrderDto, userId: string): Promise<OrderPublic> {
    return this.prismaService.$transaction(async (tx) => {
      const { address, comment, paymentMethod } = dto;
      const cart = await this.cartService.getCart(userId, tx);

      if (!cart.items.length) {
        throw new BadRequestException("Корзина пустая");
      }

      const hasUnavailableProducts = cart.items.some((item) => !item.product.isActive);

      if (hasUnavailableProducts) {
        throw new ConflictException("Один или несколько товаров в корзине больше недоступны");
      }

      const productsIds = cart.items.map((item) => item.product.id);

      const products = await tx.product.findMany({
        where: { id: { in: productsIds } },
        select: { id: true, quantity: true },
      });

      const productMap = new Map(products.map((product) => [product.id, product.quantity]));

      cart.items.forEach((item) => {
        const productQuantity = productMap.get(item.product.id);
        if (productQuantity === undefined || item.quantity > productQuantity) {
          throw new ConflictException("Недостаточное количество товара на складе");
        }
      });

      const totalPrice = new Prisma.Decimal(cart.totalPrice);
      const order = await tx.order.create({
        data: {
          address,
          comment,
          paymentMethod,
          totalPrice,
          userId,
        },
      });

      const orderItemsPublic = await this.createOrderItems(order.id, cart.items, tx);

      await this.cartService.clearCart(userId, tx);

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
    });
  }

  private async createOrderItems(
    orderId: string,
    items: CartItemPublic[],
    tx: Prisma.TransactionClient,
  ): Promise<OrderItemPublic[]> {
    const orderItems = items.map((item) => ({
      orderId: orderId,
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      price: new Prisma.Decimal(item.product.price),
    }));

    const result = await tx.orderItem.createManyAndReturn({
      data: orderItems,
    });

    return result.map((item) => ({
      id: item.id,
      productName: item.productName,
      productId: item.productId,
      quantity: item.quantity,
      price: item.price.toString(),
    }));
  }
}
