import { PartialType } from '@nestjs/swagger';
import { CreatePendingReservationDto} from './create-reserva.dto';

export class UpdateReservaDto extends PartialType(CreatePendingReservationDto) {}
