import { UserRole } from 'src/modules/users/entities/user.entity';

export interface JwtPayload {
  userId: string;
  role: UserRole;
}

export interface LoginResponse {
  access_token: string;
}
