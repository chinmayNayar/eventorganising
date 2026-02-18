/**
 * Auth module DTOs and types.
 * Request/response shapes at API boundary.
 */

export interface RegisterDto {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  role?: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginDto {
  email: string;
  password: string;
  deviceId?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface AuthUserDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  emailVerified: boolean;
  roles: { role: string }[];
  createdAt: Date;
}

export interface AuthResponseDto {
  accessToken: string;
  refreshToken: string;
  expiresIn: string;
  refreshTokenExpiresIn: string;
  user: AuthUserDto;
}

export interface ProfileResponseDto {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  emailVerified: boolean;
  createdAt: Date;
  roles: { role: string }[];
}

export interface RefreshResponseDto {
  accessToken: string;
  expiresIn: string;
}
