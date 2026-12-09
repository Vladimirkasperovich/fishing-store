import { Module } from "@nestjs/common";
import { CartService } from "./cart.service.js";
import { CartController } from "./cart.controller.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { TokenModule } from "../token/token.module.js";

@Module({
  imports: [PrismaModule, TokenModule],
  controllers: [CartController],
  providers: [CartService, JwtAuthGuard],
  exports: [CartService],
})
export class CartModule {}
