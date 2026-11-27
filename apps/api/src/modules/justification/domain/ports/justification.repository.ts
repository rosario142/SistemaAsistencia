import type {
  JustificationRequest,
  JustificationStatus,
  Prisma,
  Student,
} from '@prisma/client';
import type { Page, TransactionClient } from '../../../../shared';

/** Token de inyección del repositorio de justificaciones. */
export const JUSTIFICATION_REPOSITORY = Symbol('JUSTIFICATION_REPOSITORY');

/**
 * Archivo recibido por multipart. Se declara aquí para no depender de
 * `@types/multer` en la capa de aplicación/infraestructura.
 */
export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  mimetype: string;
  size: number;
}

/** Registro de asistencia con su estudiante y su eventual justificación. */
export type AttendanceRecordForSubmission = Prisma.AttendanceRecordGetPayload<{
  include: { student: true; justification: true };
}>;

/** Solicitud con sus adjuntos (forma de respuesta del contrato HTTP). */
export type JustificationWithAttachments = Prisma.JustificationRequestGetPayload<{
  include: { attachments: true };
}>;

/** Adjunto con el dueño de la solicitud, para autorizar su descarga. */
export type AttachmentForDownload = Prisma.JustificationAttachmentGetPayload<{
  include: { request: { select: { studentId: true } } };
}>;

/** Datos persistentes de un archivo adjunto ya escrito en disco. */
export interface CreateJustificationAttachmentData {
  fileName: string;
  filePath: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: Date;
}

/** Datos necesarios para crear una solicitud de justificación. */
export interface CreateJustificationData {
  attendanceRecordId: string;
  studentId: string;
  reason: string;
  submittedAt: Date;
  attachments: CreateJustificationAttachmentData[];
}

/** Filtros de listado. `studentId` se fija según el rol del usuario. */
export interface JustificationListFilter {
  status?: JustificationStatus;
  studentId?: string;
  page: number;
  pageSize: number;
}

/** Decisiones permitidas al revisar una solicitud. */
export type JustificationDecision = Extract<JustificationStatus, 'APPROVED' | 'REJECTED'>;

/** Comando de revisión: incluye la fecha del reloj de dominio. */
export interface ReviewJustificationData {
  id: string;
  decision: JustificationDecision;
  comment?: string;
  reviewedById: string;
  reviewedAt: Date;
}

/** Estado antes y después de la revisión (para la auditoría de negocio). */
export interface ReviewJustificationResult {
  before: JustificationWithAttachments;
  after: JustificationWithAttachments;
}

/** Puerto de persistencia de justificaciones y sus adjuntos. */
export interface JustificationRepository {
  findAttendanceRecordForSubmission(id: string): Promise<AttendanceRecordForSubmission | null>;
  findJustificationByAttendanceRecordId(attendanceRecordId: string): Promise<JustificationRequest | null>;
  findStudentByEmail(email: string): Promise<Student | null>;
  /** Correo del estudiante, destinatario de la notificación de decisión. */
  findStudentEmailById(studentId: string): Promise<string | null>;
  createJustification(data: CreateJustificationData): Promise<JustificationWithAttachments>;
  listJustifications(filter: JustificationListFilter): Promise<Page<JustificationWithAttachments>>;
  findJustificationById(
    id: string,
    tx?: TransactionClient,
  ): Promise<JustificationWithAttachments | null>;
  findAttachmentForDownload(id: string): Promise<AttachmentForDownload | null>;
  /**
   * Actualiza la solicitud y el registro de asistencia en una sola transacción.
   * Si se recibe `tx`, se reutiliza la transacción del caso de uso (que también
   * escribe la auditoría); si no, abre la suya propia.
   */
  reviewJustification(
    data: ReviewJustificationData,
    tx?: TransactionClient,
  ): Promise<ReviewJustificationResult | null>;
}
