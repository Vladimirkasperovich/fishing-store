import { Module } from "@nestjs/common";
import { OrderService } from "./order.service.js";
import { OrderController } from "./order.controller.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { TokenModule } from "../token/token.module.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { CartModule } from "../cart/cart.module.js";

@Module({
  imports: [PrismaModule, TokenModule, CartModule],
  controllers: [OrderController],
  providers: [OrderService, JwtAuthGuard],
})
export class OrderModule {}
