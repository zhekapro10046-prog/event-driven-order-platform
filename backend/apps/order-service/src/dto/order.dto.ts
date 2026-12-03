import { IsNumber, IsPositive, IsString } from 'class-validator';

export class CreateOrderDto {
  @IsNumber()
  @IsPositive()
  totalPrice!: number;

  @IsString()
  productId!: string;

  @IsNumber()
  @IsPositive()
  quantity!: number;
}
