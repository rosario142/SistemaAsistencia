import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { AppConfigShape } from '../../../shared';
import type { JustificationDecisionMail, Mailer } from '../domain/ports/mailer';

/**
 * Envío de correos: si no hay SMTP configurado (entorno de desarrollo),
 * se loguea el link de restablecimiento en consola; con SMTP usa nodemailer.
 */
@Injectable()
export class ConsoleMailerService implements Mailer {
  private readonly logger = new Logger(ConsoleMailerService.name);

  constructor(private readonly config: ConfigService) {}

  async sendPasswordReset(to: string, resetUrl: string): Promise<void> {
    const smtp = this.config.get<AppConfigShape['smtp']>('app.smtp');

    if (!smtp?.host) {
      this.logger.log(`[PasswordReset] SMTP sin configurar. Link para ${to}: ${resetUrl}`);
      return;
    }

    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });

    await transporter.sendMail({
      from: smtp.from,
      to,
      subject: 'SICAE — Restablecer tu contraseña',
      text: `Recibimos una solicitud para restablecer tu contraseña. Abre este enlace (válido por 30 minutos): ${resetUrl}`,
      html: `<p>Recibimos una solicitud para restablecer tu contraseña.</p><p><a href="${resetUrl}">Haz clic aquí para restablecerla</a> (válido por 30 minutos).</p>`,
    });
  }

  async sendJustificationDecision(mail: JustificationDecisionMail): Promise<void> {
    const smtp = this.config.get<AppConfigShape['smtp']>('app.smtp');
    const subject =
      mail.decision === 'APPROVED'
        ? 'SICAE — Justificación aprobada'
        : 'SICAE — Justificación rechazada';

    if (!smtp?.host) {
      this.logger.log(
        `[Justificación] SMTP sin configurar. ${subject} para ${mail.to}: ${mail.decision}`,
      );
      return;
    }

    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
    });

    await transporter.sendMail({
      from: smtp.from,
      to: mail.to,
      subject,
      text: `${subject}. Motivo: ${mail.reason}.${mail.comment ? ` Comentario: ${mail.comment}` : ''}`,
      html: `<p>${subject}.</p><p><strong>Motivo:</strong> ${this.escapeHtml(mail.reason)}</p>${mail.comment ? `<p><strong>Comentario:</strong> ${this.escapeHtml(mail.comment)}</p>` : ''}`,
    });
  }

  /** Escapa contenido introducido por el usuario antes de incrustarlo en HTML. */
  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}
