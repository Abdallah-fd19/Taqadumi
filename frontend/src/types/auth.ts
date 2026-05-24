export interface User {
  id: string;
  email: string;
  username: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  display_name: string;
  bio: string | null;
  avatar: string | null;
  height_cm: string | null;
  weight_kg: string | null;
  date_of_birth: string | null;
  gender: 'male' | 'female' | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User;
  access: string;
  refresh: string;
}

export interface RegisterResponse {
  detail: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  username: string;
  password: string;
}
