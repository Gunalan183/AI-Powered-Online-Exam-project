export type Role = 'admin' | 'faculty' | 'student'

export interface HealthStatus {
  status: 'ok' | 'degraded'
  app: string
  environment: string
  database: 'connected' | 'unreachable'
}

export interface User {
  id: string
  name: string
  email: string
  role: Role
  account_status: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: User
}
