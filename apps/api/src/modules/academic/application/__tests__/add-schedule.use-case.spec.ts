import { NotFoundError, ValidationError } from '../../../../shared';
import type { SectionRepository } from '../../domain/ports/section.repository';
import { AddScheduleUseCase, type AddScheduleCommand } from '../add-schedule.use-case';

describe('AddScheduleUseCase', () => {
  const sections = {
    sectionExists: jest.fn(),
    addSchedule: jest.fn(),
  };

  let useCase: AddScheduleUseCase;

  const command: AddScheduleCommand = {
    dayOfWeek: 0,
    startTime: '07:30',
    endTime: '09:00',
    room: '  Aula 101  ',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new AddScheduleUseCase(sections as unknown as SectionRepository);
  });

  it('convierte HH:mm a fechas UTC de 1970 y guarda el horario con la sala recortada', async () => {
    const created = { id: 'schedule-1' };
    sections.sectionExists.mockResolvedValue(true);
    sections.addSchedule.mockResolvedValue(created);

    const result = await useCase.execute('section-1', command);

    expect(sections.addSchedule).toHaveBeenCalledWith('section-1', {
      dayOfWeek: 0,
      startTime: new Date('1970-01-01T07:30:00.000Z'),
      endTime: new Date('1970-01-01T09:00:00.000Z'),
      room: 'Aula 101',
    });
    expect(result).toBe(created);
  });

  it('guarda room como undefined si no se informa una sala', async () => {
    sections.sectionExists.mockResolvedValue(true);
    sections.addSchedule.mockResolvedValue({ id: 'schedule-2' });

    await useCase.execute('section-1', { ...command, room: '   ' });

    expect(sections.addSchedule).toHaveBeenCalledWith(
      'section-1',
      expect.objectContaining({ room: undefined }),
    );
  });

  it('lanza NotFoundError si la sección no existe', async () => {
    sections.sectionExists.mockResolvedValue(false);

    await expect(useCase.execute('missing-section', command)).rejects.toBeInstanceOf(NotFoundError);
    expect(sections.addSchedule).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si el día está fuera de 0–6', async () => {
    sections.sectionExists.mockResolvedValue(true);

    await expect(useCase.execute('section-1', { ...command, dayOfWeek: -1 })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(useCase.execute('section-1', { ...command, dayOfWeek: 7 })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(sections.addSchedule).not.toHaveBeenCalled();
  });

  it('lanza ValidationError si la hora de inicio no es anterior a la de fin', async () => {
    sections.sectionExists.mockResolvedValue(true);

    await expect(
      useCase.execute('section-1', { ...command, startTime: '09:00', endTime: '09:00' }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(sections.addSchedule).not.toHaveBeenCalled();
  });
});
