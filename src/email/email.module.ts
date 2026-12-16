import { Module } from '@nestjs/common';
import { join } from 'path';
import { EmailService } from './email.service';
// import { MailerModule } from '@nestjs-modules/mailer';
// import { HandlebarsAdapter } from '@nestjs-modules/mailer/adapters/handlebars.adapter.js';

@Module({
    imports: [
    // MailerModule.forRoot({
    //     transport: {
    //         host: process.env.EMAIL_HOST,
    //         port: process.env.EMAIL_PORT,
    //         secure: true,
    //         auth: {
    //             user: process.env.EMAIL_USER,
    //             pass: process.env.EMAIL_PASSWORD,
    //         },
    //         },
    //         preview: true,
    //         defaults: {
    //         from: process.env.EMAIL_FROM,
    //         },
    //         template: {
    //         dir: join(__dirname, 'templates'),
    //         adapter: new HandlebarsAdapter(),
    //         options: {
    //             strict: true,
    //         },
    //     },
    // }),
    ],
    providers: [EmailService],
    exports: [EmailService],
})
export class EmailModule {}
