import { Body, Controller, Get, Inject, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Page } from '../../../shared';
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
  async create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    const user = await this.createUserUseCase.execute({
      email: dto.email,
      firstName: dto.firstName,
      lastName: dto.lastName,
      password: dto.password,
      roleNames: dto.roleNames,
    });
    return toUserResponse(user);
  }

  @Post(':id/roles')
  @ApiOperation({ summary: 'Reemplaza los roles de un usuario (ADMIN)' })
  async assignRoles(@Param('id') id: string, @Body() dto: AssignRoleDto): Promise<UserResponse> {
    const user = await this.assignRoleUseCase.execute(id, dto.roleNames);
    return toUserResponse(user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Activa o desactiva un usuario (ADMIN)' })
  async setActive(
    @Param('id') id: string,
    @Body() dto: SetUserActiveDto,
    @CurrentUser() currentUser: AuthUser,
  ): Promise<UserResponse> {
    const user = await this.setUserActiveUseCase.execute(id, dto.active, currentUser.id);
    return toUserResponse(user);
  }
}
