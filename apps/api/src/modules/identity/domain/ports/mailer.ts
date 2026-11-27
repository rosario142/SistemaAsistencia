/** Token de inyección del servicio de correo. */
export const MAILER = Symbol('MAILER');

/** Entrada de la notificación de una decisión de justificación (RF-JU-05). */
export interface JustificationDecisionMail {
  to: string;
  decision: 'APPROVED' | 'REJECTED';
  reason: string;
  comment?: string;
}

/** Puerto de envío de correos electrónicos. */
export interface Mailer {
  sendPasswordReset(to: string, resetUrl: string): Promise<void>;
  sendJustificationDecision(mail: JustificationDecisionMail): Promise<void>;
}
