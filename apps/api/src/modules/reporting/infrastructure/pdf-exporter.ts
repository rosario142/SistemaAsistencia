import { Injectable } from '@nestjs/common';
import PDFDocument from 'pdfkit';
import type { AttendanceBySectionReport, AttendanceExporter } from '../domain/ports/report.repository';

/** Exportador de asistencia a PDF basado en PDFKit. */
@Injectable()
export class PdfAttendanceExporter implements AttendanceExporter {
  export(report: AttendanceBySectionReport): Promise<Buffer> {
    return new Promise<Buffer>((resolve, reject) => {
      const document = new PDFDocument({ size: 'A4', margin: 48 });
      const chunks: Buffer[] = [];

      document.on('data', (chunk: Buffer) => chunks.push(chunk));
      document.on('end', () => resolve(Buffer.concat(chunks)));
      document.on('error', (error: Error) => reject(error));

      document.fontSize(16).text('Reporte de asistencia por sección');
      document.moveDown(0.5).fontSize(11).text(`Sección: ${report.section.name}`);
      document.text(`Curso: ${report.section.course.name}`);
      document.moveDown();

      for (const row of report.rows) {
        document.text(
          `${row.date.toISOString().slice(0, 10)} | Presentes: ${row.present} | Ausentes: ${row.absent} | Justificados: ${row.justified}`,
        );
      }

      if (report.rows.length === 0) {
        document.text('No hay sesiones en el rango solicitado.');
      }

      document.end();
    });
  }
}
