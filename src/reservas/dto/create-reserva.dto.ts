import { IsDateString, IsEmail, IsNumber, IsOptional, IsString } from "class-validator";

export class CreatePendingReservationDto {
    @IsNumber()
    roomId: number;

    @IsDateString()
    checkIn: string;

    @IsDateString()
    checkOut: string;

    @IsString()
    guestName: string;

    @IsEmail()
    guestEmail: string;

    @IsOptional()
    @IsString()
    guestPhone?: string;
}

