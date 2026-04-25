import { SetMetadata } from '@nestjs/common';
import { ROLE_METADATA, UserRole } from '../guards/role.guard';

export const Roles = (...roles: UserRole[]) =>
  SetMetadata(ROLE_METADATA, roles);
