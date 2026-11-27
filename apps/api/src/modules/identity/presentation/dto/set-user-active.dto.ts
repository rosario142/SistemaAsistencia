import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetUserActiveDto {
  @ApiProperty({ example: false, description: 'false desactiva el acceso del usuario' })
  @IsBoolean()
  active: boolean;
}
