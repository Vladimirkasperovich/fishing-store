import type { OrderItemPublic } from "./order-item-public.types.js";
import type { OrderStatus, PaymentMethod } from "../../generated/prisma/enums.js";

export interface OrderPublic {
  id: string;
  address: string;
  paymentMethod: PaymentMethod;
  comment: string | null;
  status: OrderStatus;
  orderItems: OrderItemPublic[];
  totalPrice: string;
  createdAt: Date;
}
