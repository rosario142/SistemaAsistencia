import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Page } from '../../../shared';
import { CreateStudentUseCase } from '../application/create-student.use-case';
import { ListStudentsUseCase } from '../application/list-students.use-case';
import { CurrentUser } from '../../identity/presentation/decorators/current-user.decorator';
import { Roles } from '../../identity/presentation/decorators/roles.decorator';
import type { AuthUser } from '../../identity/presentation/types/auth-user.type';
import { CreateStudentDto } from './dto/create-student.dto';
import { ListStudentsQueryDto } from './dto/list-students.query.dto';
import { toStudentResponse, type StudentResponse } from './responses/student.response';

@ApiTags('enrollment')
@ApiBearerAuth()
@Controller('students')
export class StudentsController {
  constructor(
    private readonly createStudentUseCase: CreateStudentUseCase,
    private readonly listStudentsUseCase: ListStudentsUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listado paginado de estudiantes' })
  async list(@Query() query: ListStudentsQueryDto): Promise<Page<StudentResponse>> {
    const page = await this.listStudentsUseCase.execute({
      page: query.page,
      pageSize: query.pageSize,
      q: query.q,
      careerId: query.careerId,
      active: query.active,
    });
    return Page.from(page.items.map(toStudentResponse), page.total, page.page, page.pageSize);
  }

  @Post()
  @Roles('ADMIN', 'COORDINADOR_ACADEMICO')
  @ApiOperation({ summary: 'Crea una ficha de estudiante (ADMIN / COORDINADOR_ACADEMICO)' })
  async create(
    @Body() dto: CreateStudentDto,
    // Usuario autenticado disponible para futura auditoría; el modelo no tiene creador.
    @CurrentUser() _user: AuthUser,
  ): Promise<StudentResponse> {
    const student = await this.createStudentUseCase.execute({
      code: dto.code,
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      careerId: dto.careerId,
    });
    return toStudentResponse(student);
  }
}
