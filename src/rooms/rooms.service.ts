import { Injectable, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { join } from 'path';
import * as fs from 'fs/promises';
import { InjectRepository } from '@nestjs/typeorm';
import { Room } from './entities/room.entity';
import { CreateRoomDto } from './dto/create-room.dto';
import { RoomImage } from './entities/room-image.entity';
import { UpdateRoomDto } from './dto/update-room.dto';

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(RoomImage)
    private readonly imageRepository: Repository<RoomImage>,
  ) {}

  async create(createRoomDto: CreateRoomDto, files: Array<Express.Multer.File>) {
    const images = (files || []).map((file) =>
      this.imageRepository.create({
        url: `/uploads/rooms/${file.filename}`,
      }),
    );

    const room = this.roomRepository.create({
      ...createRoomDto,
      images,
    });

    return await this.roomRepository.save(room);
  }

  // async findAll() {
  //   return this.roomRepository.find();
  // }

  // async findAllRooms() {
  //   return this.roomRepository.find();
  // }

  async findAll(): Promise<Room[]> {
    return await this.roomRepository.find({
      relations: { images: true }, // Fuerza la carga de imágenes
      order: { name: 'ASC' },
    });
  }

  async findOne(id: number) {
    return this.roomRepository.findOne({ 
      where: { id },
      relations: { images: true }
    });
  }

  // Helper privado para eliminar archivos físicos sin romper el flujo si no existen
  private async deletePhysicalFile(relativeUrl: string): Promise<void> {
    const fullPath = join(process.cwd(), relativeUrl);
    try {
      await fs.unlink(fullPath);
    } catch {
      // El archivo ya no existía en disco
    }
  }

  async update(
    id: number,
    updateRoomDto: UpdateRoomDto,
    files: Array<Express.Multer.File>,
  ): Promise<Room> {
    const room = await this.roomRepository.findOne({
      where: { id },
      relations: { images: true },
    });
    if (!room) throw new NotFoundException(`Room #${id} no encontrada`);

    // Actualizar campos de texto
    Object.assign(room, updateRoomDto);

    // Añadir nuevas imágenes si se subieron
    if (files?.length) {
      const newImages = files.map((file) =>
        this.imageRepository.create({
          url: `/uploads/rooms/${file.filename}`,
        }),
      );
      room.images = [...room.images, ...newImages];
    }

    return await this.roomRepository.save(room);
  }

  async removeImage(imageId: string): Promise<{ deleted: boolean }> {
    const image = await this.imageRepository.findOne({ where: { id: imageId } });
    if (!image) throw new NotFoundException(`Imagen #${imageId} no encontrada`);

    await this.deletePhysicalFile(image.url);
    await this.imageRepository.remove(image);

    return { deleted: true };
  }

  async removeRoom(id: number): Promise<{ deleted: boolean }> {
    const room = await this.roomRepository.findOne({
      where: { id },
      relations: { images: true },
    });
    if (!room) throw new NotFoundException(`Room #${id} no encontrada`);

    for (const img of room.images) {
      await this.deletePhysicalFile(img.url);
    }

    await this.roomRepository.remove(room);
    return { deleted: true };
  }
}
