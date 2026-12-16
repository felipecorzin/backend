import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { join } from 'path';
import * as express from 'express';
import { ConfigService } from '@nestjs/config';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { NestExpressApplication } from '@nestjs/platform-express';


async function bootstrap() {
  const logger = new Logger('Delivery');
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true
  });
  const configService = app.get(ConfigService);
  
  app.setGlobalPrefix('/api/');
  app.enableCors({
    origin: [
      'http://localhost:4200', 
      'http://localhost:4300',
    ], // Puertos locales de tus tres apps Angular
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    // allowedHeaders: 'Content-Type, Authorization',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      forbidNonWhitelisted: true,
    }),
  );

  app.use(express.json({ limit: '100mb' }));
  app.use(express.urlencoded({ extended: true, limit: '100mb' }));

  const config = new DocumentBuilder()
    .setTitle('Ecommerce API')
    .setDescription(
      'API para utilizar tienda en linea',
    )
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  
  // Expone http://localhost:3000/uploads/...
  // app.useStaticAssets(join(__dirname, '..', 'uploads'), {
  //   prefix: '/uploads/',
  // });
  // Servir la carpeta 'uploads' bajo el prefijo '/public'

  // Directorio Público
  app.useStaticAssets(join(__dirname, '..', 'public'));
  

  const port = process.env.PORT || 3000;
  await app.listen(port);
  logger.log(`Server is running on port ${port}`);
}
bootstrap();
