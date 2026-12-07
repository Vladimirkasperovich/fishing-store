import { IsInt, IsUUID, Min } from "class-validator";

export class AddCartItemDto {
  @IsUUID("all", {
    message: "Некорректный идентификатор товара",
  })
  productId: string;

  @IsInt({
    message: "Количество должно быть целым числом",
  })
  @Min(1, {
    message: "Количество товара должно быть не меньше 1",
  })
  quantity: number;
}
