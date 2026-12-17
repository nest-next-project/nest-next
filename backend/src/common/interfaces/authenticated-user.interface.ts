import { Role } from '../enums/role.enum.js';

export interface JwtPayload {
  sub: number;
  email: string;
  role: Role;
}

export interface AuthenticatedUser {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  isActive: boolean;
  teamId: number | null;
}
