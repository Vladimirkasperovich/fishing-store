import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from "@nestjs/common";
import { OrderService } from "./order.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { CreateOrderDto } from "./dto/create-order.dto.js";
import type { AuthenticatedRequest } from "../auth/types/authenticated-request.types.js";
import { OrderPublic } from "./types/order-public.types.js";

@Controller("orders")
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post("create")
  @HttpCode(HttpStatus.CREATED)
  async createOrder(
    @Body() body: CreateOrderDto,
    @Req() request: AuthenticatedRequest,
  ): Promise<OrderPublic> {
    return this.orderService.createOrder(body, request.userId);
  }
}
