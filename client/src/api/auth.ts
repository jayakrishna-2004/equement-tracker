import { apiRequest } from './client';
import type { AuthSession, LoginCredentials } from '../types/auth';

export async function loginRequest(credentials: LoginCredentials): Promise<AuthSession> {
  return apiRequest<AuthSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function registerRequest(credentials: LoginCredentials): Promise<AuthSession> {
  return apiRequest<AuthSession>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}
