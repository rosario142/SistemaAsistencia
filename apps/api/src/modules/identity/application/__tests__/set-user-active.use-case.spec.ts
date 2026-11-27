import { NotFoundError, ValidationError } from '../../../../shared';
import type { UserEntity } from '../../domain/entities/user.entity';
import type { UserRepository } from '../../domain/ports/user.repository';
import { SetUserActiveUseCase } from '../set-user-active.use-case';

describe('SetUserActiveUseCase', () => {
  const users = { findByIdWithRoles: jest.fn(), setActive: jest.fn() };
  let useCase: SetUserActiveUseCase;

  const activeUser = { id: 'user-1', active: true } as unknown as UserEntity;

  beforeEach(() => {
    jest.clearAllMocks();
    users.findByIdWithRoles.mockResolvedValue(activeUser);
    users.setActive.mockResolvedValue({ ...activeUser, active: false });
    useCase = new SetUserActiveUseCase(users as unknown as UserRepository);
  });

  it('desactiva a otro usuario', async () => {
    const result = await useCase.execute('user-1', false, 'admin-1');

    expect(users.setActive).toHaveBeenCalledWith('user-1', false);
    expect(result.active).toBe(false);
  });

  it('impide que un ADMIN se desactive a sí mismo', async () => {
    await expect(useCase.execute('admin-1', false, 'admin-1')).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(users.findByIdWithRoles).not.toHaveBeenCalled();
    expect(users.setActive).not.toHaveBeenCalled();
  });

  it('es idempotente si el usuario ya tiene el estado solicitado', async () => {
    const result = await useCase.execute('user-1', true, 'admin-1');

    expect(users.setActive).not.toHaveBeenCalled();
    expect(result).toBe(activeUser);
  });

  it('rechaza un id inexistente', async () => {
    users.findByIdWithRoles.mockResolvedValue(null);

    await expect(useCase.execute('missing', false, 'admin-1')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
