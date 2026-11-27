import type { Student } from '@prisma/client';
import { ConflictError, NotFoundError } from '../../../../shared';
import type { CreateStudentData, StudentRepository } from '../../domain/ports/student.repository';
import { CreateStudentUseCase } from '../create-student.use-case';

describe('CreateStudentUseCase', () => {
  const students = {
    careerExists: jest.fn(),
    findStudentByCode: jest.fn(),
    findStudentByEmail: jest.fn(),
    createStudent: jest.fn(),
    listStudents: jest.fn(),
  };

  let useCase: CreateStudentUseCase;

  const dto: CreateStudentData = {
    code: '  EST-001  ',
    firstName: '  Ana  ',
    lastName: '  Pérez  ',
    email: '  ana@sicae.edu  ',
    careerId: 'career-1',
  };

  const createdStudent = {
    id: 'student-1',
    code: 'EST-001',
    firstName: 'Ana',
    lastName: 'Pérez',
    email: 'ana@sicae.edu',
    careerId: 'career-1',
  } as unknown as Student;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new CreateStudentUseCase(students as unknown as StudentRepository);
  });

  it('crea al estudiante con los datos normalizados', async () => {
    students.findStudentByCode.mockResolvedValue(null);
    students.findStudentByEmail.mockResolvedValue(null);
    students.careerExists.mockResolvedValue(true);
    students.createStudent.mockResolvedValue(createdStudent);

    const result = await useCase.execute(dto);

    expect(students.findStudentByCode).toHaveBeenCalledWith('EST-001');
    expect(students.findStudentByEmail).toHaveBeenCalledWith('ana@sicae.edu');
    expect(students.careerExists).toHaveBeenCalledWith('career-1');
    expect(students.createStudent).toHaveBeenCalledWith({
      code: 'EST-001',
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@sicae.edu',
      careerId: 'career-1',
    });
    expect(result).toBe(createdStudent);
  });

  it('crea al estudiante sin carrera cuando no se indica careerId', async () => {
    students.findStudentByCode.mockResolvedValue(null);
    students.findStudentByEmail.mockResolvedValue(null);
    students.createStudent.mockResolvedValue(createdStudent);

    await useCase.execute({ ...dto, careerId: undefined });

    expect(students.careerExists).not.toHaveBeenCalled();
    expect(students.createStudent).toHaveBeenCalledWith({
      code: 'EST-001',
      firstName: 'Ana',
      lastName: 'Pérez',
      email: 'ana@sicae.edu',
      careerId: undefined,
    });
  });

  it('lanza ConflictError si el código ya existe', async () => {
    students.findStudentByCode.mockResolvedValue(createdStudent);

    const error = await useCase.execute(dto).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('EST-001');
    expect(students.findStudentByEmail).not.toHaveBeenCalled();
    expect(students.createStudent).not.toHaveBeenCalled();
  });

  it('lanza ConflictError si el email ya existe', async () => {
    students.findStudentByCode.mockResolvedValue(null);
    students.findStudentByEmail.mockResolvedValue(createdStudent);

    const error = await useCase.execute(dto).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).message).toContain('ana@sicae.edu');
    expect(students.careerExists).not.toHaveBeenCalled();
    expect(students.createStudent).not.toHaveBeenCalled();
  });

  it('lanza NotFoundError si la carrera no existe', async () => {
    students.findStudentByCode.mockResolvedValue(null);
    students.findStudentByEmail.mockResolvedValue(null);
    students.careerExists.mockResolvedValue(false);

    await expect(useCase.execute(dto)).rejects.toBeInstanceOf(NotFoundError);
    expect(students.createStudent).not.toHaveBeenCalled();
  });
});
