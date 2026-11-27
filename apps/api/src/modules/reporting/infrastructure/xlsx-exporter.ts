import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { AttendanceBySectionReport, AttendanceExporter } from '../domain/ports/report.repository';

/** Exportador de asistencia a XLSX basado en ExcelJS. */
@Injectable()
export class XlsxAttendanceExporter implements AttendanceExporter {
  async export(report: AttendanceBySectionReport): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Asistencia');

    worksheet.columns = [
      { header: 'Fecha', key: 'date', width: 16 },
      { header: 'Presentes', key: 'present', width: 12 },
      { header: 'Ausentes', key: 'absent', width: 12 },
      { header: 'Justificados', key: 'justified', width: 14 },
    ];

    // El nombre del curso se conserva en la primera línea para identificar el archivo.
    worksheet.addRow([`Sección: ${report.section.name} — Curso: ${report.section.course.name}`]);

    for (const row of report.rows) {
      worksheet.addRow({
        date: row.date.toISOString().slice(0, 10),
        present: row.present,
        absent: row.absent,
        justified: row.justified,
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
