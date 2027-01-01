export type Role = 'ADMIN' | 'VENDOR' | 'CUSTOMER';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  roles: Role[];
  permissions?: string[];
  /** Present for VENDOR users. */
  vendorId?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}
