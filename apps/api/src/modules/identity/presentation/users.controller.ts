import { Body, Controller, Get, Inject, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { Page } from '../../../shared';
import { setAuditSnapshot } from '../../audit/audit.interceptor';
import { AssignRoleUseCase } from '../application/assign-role.use-case';
import { CreateUserUseCase } from '../application/create-user.use-case';
import { SetUserActiveUseCase } from '../application/set-user-active.use-case';
import { USER_REPOSITORY, type UserRepository } from '../domain/ports/user.repository';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles } from './decorators/roles.decorator';
import { AssignRoleDto } from './dto/assign-role.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { ListUsersQueryDto } from './dto/list-users.query.dto';
import { SetUserActiveDto } from './dto/set-user-active.dto';
import type { AuthUser } from './types/auth-user.type';
import { toUserResponse, type UserResponse } from './responses/user.response';

@ApiTags('users')
@ApiBearerAuth()
@Roles('ADMIN')
@Controller('users')
export class UsersController {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    private readonly createUserUseCase: CreateUserUseCase,
    private readonly assignRoleUseCase: AssignRoleUseCase,
    private readonly setUserActiveUseCase: SetUserActiveUseCase,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Listado paginado de usuarios (ADMIN)' })
  async list(@Query() query: ListUsersQueryDto): Promise<Page<UserResponse>> {
    const page = await this.users.list({
      page: query.page,
      pageSize: query.pageSize,
      q: query.q,
      active: query.active,
    });
    return Page.from(
      page.items.map(toUserResponse),
      page.total,
      page.page,
      page.pageSize,
    );
  }

  @Post()
  @ApiOperation({ summary: 'Crea un usuario con sus roles (ADMIN)' })
  async create(@Body() dto: CreateUserDto, @Req() request: Request): Promise<UserResponse> {
    const user = await this.createUserUseCase.execute({
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      password: dto.password,
      roleNames: dto.roleNames,
    });
    const response = toUserResponse(user);
    setAuditSnapshot(request, { after: response });
    return response;
  }

  @Post(':id/roles')
  @ApiOperation({ summary: 'Reemplaza los roles de un usuario (ADMIN)' })
  async assignRoles(
    @Param('id') id: string,
    @Body() dto: AssignRoleDto,
    @Req() request: Request,
  ): Promise<UserResponse> {
    const previous = await this.users.findByIdWithRoles(id);
    if (previous) setAuditSnapshot(request, { before: toUserResponse(previous) });
    const user = await this.assignRoleUseCase.execute(id, dto.roleNames);
    const response = toUserResponse(user);
    setAuditSnapshot(request, { after: response });
    return response;
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Activa o desactiva un usuario (ADMIN)' })
  async setActive(
    @Param('id') id: string,
    @Body() dto: SetUserActiveDto,
    @CurrentUser() currentUser: AuthUser,
    @Req() request: Request,
  ): Promise<UserResponse> {
    const previous = await this.users.findByIdWithRoles(id);
    if (previous) setAuditSnapshot(request, { before: toUserResponse(previous) });
    const user = await this.setUserActiveUseCase.execute(id, dto.active, currentUser.id);
    const response = toUserResponse(user);
    setAuditSnapshot(request, { after: response });
    return response;
  }
}
