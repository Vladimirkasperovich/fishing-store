import { Controller, Get, Req, UseGuards } from "@nestjs/common";
import { CartService } from "./cart.service.js";
import type { AuthenticatedRequest } from "../auth/types/authenticated-request.types.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { CartPublic } from "./types/cart-public.types.js";

@Controller("cart")
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getCart(@Req() request: AuthenticatedRequest): Promise<CartPublic> {
    return this.cartService.getCart(request.userId);
  }
}
