import { Injectable } from '@nestjs/common';
import { Prisma, type JustificationRequest, type Student } from '@prisma/client';
import { ConflictError, Page, PrismaService, type TransactionClient } from '../../../shared';
import {
  type AttachmentForDownload,
  type AttendanceRecordForSubmission,
  type CreateJustificationData,
  type JustificationDecision,
  type JustificationListFilter,
  type JustificationRepository,
  type JustificationWithAttachments,
  type ReviewJustificationData,
  type ReviewJustificationResult,
} from '../domain/ports/justification.repository';

/** Adjuntos ordenados por fecha de subida (forma de respuesta del contrato). */
const JUSTIFICATION_INCLUDE = {
  attachments: { orderBy: { uploadedAt: 'asc' } },
} satisfies Prisma.JustificationRequestInclude;

/** Implementación Prisma del puerto `JustificationRepository`. */
@Injectable()
export class PrismaJustificationRepository implements JustificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAttendanceRecordForSubmission(
    id: string,
  ): Promise<AttendanceRecordForSubmission | null> {
    return this.prisma.attendanceRecord.findUnique({
      where: { id },
      include: { student: true, justification: true },
    });
  }

  findJustificationByAttendanceRecordId(
    attendanceRecordId: string,
  ): Promise<JustificationRequest | null> {
    return this.prisma.justificationRequest.findUnique({ where: { attendanceRecordId } });
  }

  findStudentByEmail(email: string): Promise<Student | null> {
    return this.prisma.student.findUnique({ where: { email } });
  }

  async findStudentEmailById(studentId: string): Promise<string | null> {
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { email: true },
    });
    return student?.email ?? null;
  }

  async createJustification(
    data: CreateJustificationData,
  ): Promise<JustificationWithAttachments> {
    try {
      return await this.prisma.justificationRequest.create({
        data: {
          reason: data.reason,
          submittedAt: data.submittedAt,
          attendanceRecord: { connect: { id: data.attendanceRecordId } },
          student: { connect: { id: data.studentId } },
          attachments: {
            create: data.attachments.map((attachment) => ({
              fileName: attachment.fileName,
              filePath: attachment.filePath,
              mimeType: attachment.mimeType,
              sizeBytes: attachment.sizeBytes,
              uploadedAt: attachment.uploadedAt,
            })),
          },
        },
        include: JUSTIFICATION_INCLUDE,
      });
    } catch (error) {
      // El `attendanceRecordId` es único: protege también contra carreras.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictError('Este registro de asistencia ya tiene una justificación');
      }
      throw error;
    }
  }

  listJustifications(
    filter: JustificationListFilter,
  ): Promise<Page<JustificationWithAttachments>> {
    const where: Prisma.JustificationRequestWhereInput = {
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.studentId ? { studentId: filter.studentId } : {}),
    };

    return Page.build(
      filter.page,
      filter.pageSize,
      (args) =>
        this.prisma.justificationRequest.findMany({
          where,
          include: JUSTIFICATION_INCLUDE,
          orderBy: { submittedAt: 'desc' },
          ...args,
        }),
      () => this.prisma.justificationRequest.count({ where }),
    );
  }

  findJustificationById(
    id: string,
    tx?: TransactionClient,
  ): Promise<JustificationWithAttachments | null> {
    const db = tx ?? this.prisma;
    return db.justificationRequest.findUnique({
      where: { id },
      include: JUSTIFICATION_INCLUDE,
    });
  }

  findAttachmentForDownload(id: string): Promise<AttachmentForDownload | null> {
    return this.prisma.justificationAttachment.findUnique({
      where: { id },
      include: { request: { select: { studentId: true } } },
    });
  }

  reviewJustification(
    data: ReviewJustificationData,
    tx?: TransactionClient,
  ): Promise<ReviewJustificationResult | null> {
    // Una sola transacción: decisión + estado del registro de asistencia.
    // El caso de uso puede pasar su propia transacción para añadir la auditoría.
    const work = async (client: TransactionClient) => {
      const before = await client.justificationRequest.findUnique({
        where: { id: data.id },
        include: JUSTIFICATION_INCLUDE,
      });
      if (!before) return null;

      const after = await client.justificationRequest.update({
        where: { id: data.id },
        data: {
          status: data.decision,
          reviewedAt: data.reviewedAt,
          reviewedById: data.reviewedById,
          reviewComment: data.comment ?? null,
        },
        include: JUSTIFICATION_INCLUDE,
      });

      // APPROVED => JUSTIFIED; REJECTED => la falta permanece ABSENT.
      await client.attendanceRecord.update({
        where: { id: before.attendanceRecordId },
        data: {
          status: this.attendanceStatusFor(data.decision),
        },
      });

      return { before, after };
    };

    return tx ? work(tx) : this.prisma.$transaction(work);
  }

  /** Traducción de la decisión al estado del registro de asistencia. */
  private attendanceStatusFor(decision: JustificationDecision): 'JUSTIFIED' | 'ABSENT' {
    return decision === 'APPROVED' ? 'JUSTIFIED' : 'ABSENT';
  }
}
