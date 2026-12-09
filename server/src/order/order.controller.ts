import { Controller, UseGuards } from "@nestjs/common";
import { OrderService } from "./order.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";

@Controller("order")
@UseGuards(JwtAuthGuard)
export class OrderController {
  constructor(private readonly orderService: OrderService) {}
}
