import { PickType } from "@nestjs/mapped-types";
import { AddCartItemDto } from "./add-cart-item.dto.js";

export class SetCartItemQuantityDto extends PickType(AddCartItemDto, ["quantity"] as const) {}
