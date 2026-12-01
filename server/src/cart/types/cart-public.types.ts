import { Cart } from "../../generated/prisma/client.js";

export interface CartPublic extends Cart {
  totalPrice: number;
}
