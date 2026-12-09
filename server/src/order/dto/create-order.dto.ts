import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { PaymentMethod } from "../../generated/prisma/enums.js";

export class CreateOrderDto {
  @IsString({ message: "Адрес должен быть строкой" })
  @IsNotEmpty({ message: "Укажите адрес доставки" })
  address: string;

  @IsOptional()
  @IsString({ message: "Комментарий должен быть строкой" })
  comment?: string;

  @IsEnum(PaymentMethod, {
    message: "Выберите корректный способ оплаты",
  })
  paymentMethod: PaymentMethod;
}
