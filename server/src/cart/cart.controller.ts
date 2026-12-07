import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, UseGuards } from "@nestjs/common";
import { CartService } from "./cart.service.js";
import type { AuthenticatedRequest } from "../auth/types/authenticated-request.types.js";
import type { CartPublic } from "./types/cart-public.types.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { AddCartItemDto } from "./dto/add-cart-item.dto.js";

@Controller("cart")
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  async getCart(@Req() request: AuthenticatedRequest): Promise<CartPublic> {
    return this.cartService.getCart(request.userId);
  }

  @Post("items")
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async addItem(@Body() body: AddCartItemDto, @Req() request: AuthenticatedRequest): Promise<void> {
    return this.cartService.addItem(body, request.userId);
  }
}
