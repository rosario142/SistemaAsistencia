import { NotFoundError, ValidationError } from '../../../../shared';
import type {
  AttendanceBySectionReport,
  AttendanceExportFormat,
  AttendanceExporter,
  ReportRepository,
} from '../../domain/ports/report.repository';
import { ExportAttendanceUseCase } from '../export-attendance.use-case';

describe('ExportAttendanceUseCase', () => {
  const reports = {
    getAttendanceBySection: jest.fn(),
  };

  const xlsxExporter = {
    export: jest.fn(),
  };

  const pdfExporter = {
    export: jest.fn(),
  };

  let useCase: ExportAttendanceUseCase;

  const report = {
    section: { id: 'section-1', name: 'Sección 1', course: { name: 'Requisitos' } },
    rows: [{ date: new Date('2026-03-09T00:00:00.000Z'), present: 8, absent: 2, justified: 1 }],
  } as unknown as AttendanceBySectionReport;

  const xlsxBuffer = Buffer.from('contenido-xlsx');
  const pdfBuffer = Buffer.from('%PDF-1.4 contenido-pdf');

  const baseCommand = {
    sectionId: 'section-1',
    from: '2026-03-01T00:00:00.000Z',
    to: '2026-03-31T00:00:00.000Z',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    reports.getAttendanceBySection.mockResolvedValue(report);
    xlsxExporter.export.mockResolvedValue(xlsxBuffer);
    pdfExporter.export.mockResolvedValue(pdfBuffer);
    useCase = new ExportAttendanceUseCase(
      reports as unknown as ReportRepository,
      xlsxExporter as unknown as AttendanceExporter,
      pdfExporter as unknown as AttendanceExporter,
    );
  });

  it('elige el exportador XLSX y devuelve su buffer', async () => {
    const result = await useCase.execute({ ...baseCommand, format: 'xlsx' });

    expect(reports.getAttendanceBySection).toHaveBeenCalledWith({
      sectionId: 'section-1',
      from: new Date('2026-03-01T00:00:00.000Z'),
      to: new Date('2026-03-31T00:00:00.000Z'),
    });
    expect(xlsxExporter.export).toHaveBeenCalledWith(report);
    expect(pdfExporter.export).not.toHaveBeenCalled();
    expect(result).toBe(xlsxBuffer);
  });

  it('elige el exportador PDF y devuelve su buffer', async () => {
    const result = await useCase.execute({ ...baseCommand, format: 'pdf' });

    expect(pdfExporter.export).toHaveBeenCalledWith(report);
    expect(xlsxExporter.export).not.toHaveBeenCalled();
    expect(result).toBe(pdfBuffer);
  });

  it('normaliza fechas Date antes de pedir el reporte', async () => {
    const from = new Date('2026-03-01T00:00:00.000Z');
    const to = new Date('2026-03-31T00:00:00.000Z');

    await useCase.execute({ ...baseCommand, from, to, format: 'xlsx' });

    expect(reports.getAttendanceBySection).toHaveBeenCalledWith({ sectionId: 'section-1', from, to });
  });

  it('lanza ValidationError si from es posterior a to', async () => {
    await expect(
      useCase.execute({
        ...baseCommand,
        from: '2026-03-31T00:00:00.000Z',
        to: '2026-03-01T00:00:00.000Z',
        format: 'pdf',
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(reports.getAttendanceBySection).not.toHaveBeenCalled();
    expect(xlsxExporter.export).not.toHaveBeenCalled();
    expect(pdfExporter.export).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si el formato no está soportado', async () => {
    const error = await useCase
      .execute({
        ...baseCommand,
        format: 'csv' as unknown as AttendanceExportFormat,
      })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).message).toContain('Formato de exportación no soportado');
    expect(reports.getAttendanceBySection).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la sección no existe', async () => {
    reports.getAttendanceBySection.mockResolvedValue(null);

    await expect(useCase.execute({ ...baseCommand, format: 'xlsx' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(xlsxExporter.export).not.toHaveBeenCalled();
    expect(pdfExporter.export).not.toHaveBeenCalled();
  });
});
