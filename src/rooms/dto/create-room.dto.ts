import { IsString, IsNotEmpty, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateRoomDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @Type(() => Number)
  @IsNumber()
  capacity: number;

  @Type(() => Number)
  @IsNumber()
  pricePerNight: number;

  @IsString()
  @IsNotEmpty()
  amenities: string;

  @IsString()
  @IsNotEmpty()
  bedType: string;

  @Type(() => Number)
  @IsNumber()
  sizeSqm: number;
}