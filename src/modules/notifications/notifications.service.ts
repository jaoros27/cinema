import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private mailTransporter: nodemailer.Transporter;

  constructor(private readonly configService: ConfigService) {
    this.mailTransporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: Number(this.configService.get('SMTP_PORT')),
      secure: false,
      ignoreTLS: true,
    });
  }

  async sendEmail(to: string, subject: string, text: string) {
    try {
      const info = await this.mailTransporter.sendMail({
        from: '"Cinema" <noreply@cinema.com>',
        to,
        subject,
        text,
        html: `<p>${text}</p>`,
      });
      this.logger.log(
        `[SEND_EMAIL] email enviado para ${to}. ID: ${info.messageId}`,
      );
    } catch (error) {
      this.logger.error(`[SEND_EMAIL] Erro ao enviar email para ${to}`, error);
    }
  }
}
