import { Module } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Room } from './entities/room.entity';
import { RoomImage } from './entities/room-image.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Room,RoomImage])],
  controllers: [RoomsController],
  providers: [RoomsService],
})
export class RoomsModule {}
