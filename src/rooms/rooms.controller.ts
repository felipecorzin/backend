import { Controller, Get, Post, Body, Patch, Param, Delete, 
  UseGuards, Put, UseInterceptors, UploadedFile, 
  ParseFilePipe, MaxFileSizeValidator, FileTypeValidator, 
  UploadedFiles,
  ParseIntPipe,
  BadRequestException} from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';
import { RoomsService } from './rooms.service';
// import { AccessTokenGuard } from '../auth/guards/access-token.guard';
// import RoleGuard from '../auth/guards/role.guard';
// import { RoleEnum } from '../common/enums/role.enum';
import { Room } from './entities/room.entity';
import LocalFileInterceptor from '../local-file/interceptors/local-file.interceptor';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { UpdateRoomDto } from './dto/update-room.dto';

// Configuración reutilizable de Multer
const multerOptions = {
  storage: diskStorage({
    destination: './uploads/rooms',
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
    },
  }),
};

@Controller('rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Post()
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: diskStorage({
        destination: './uploads/rooms',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return cb(
            new BadRequestException('Solo se permiten imágenes (jpg, jpeg, png, webp)'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async create(
    @Body() createRoomDto: CreateRoomDto,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 5 }), // 5MB
        ],
        fileIsRequired: false,
      }),
    )
    files: Array<Express.Multer.File>,
  ) {
    return this.roomsService.create(createRoomDto, files);
  }

  @Get('getAll')
  findAll(): Promise<Room[]> {
    return this.roomsService.findAll();
  }

  @Get('getAllRooms')
  findAllRooms(): Promise<Room[]> {
    return this.roomsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: number) {
    return this.roomsService.findOne(id);
  }

  // Añadir en RoomsController
  @Patch(':id')
  @UseInterceptors(
    FilesInterceptor('images', 10, {
      storage: diskStorage({
        destination: './uploads/rooms',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
          return cb(new BadRequestException('Formato de imagen no válido'), false);
        }
        cb(null, true);
      },
    }),
  )
  update(
    @Param('id') id: number,
    @Body() updateRoomDto: UpdateRoomDto,
    @UploadedFiles(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: 1024 * 1024 * 5 })],
        fileIsRequired: false,
      }),
    )
    files: Array<Express.Multer.File>,
  ) {
    return this.roomsService.update(id, updateRoomDto, files);
  }

  @Delete('images/:imageId')
  removeImage(@Param('imageId') imageId: string) {
    return this.roomsService.removeImage(imageId);
  }

  @Delete(':id')
  removeRoom(@Param('id') id: number) {
    return this.roomsService.removeRoom(id);
  }

}

