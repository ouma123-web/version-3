// User types for admin account management

export interface BackendUser {
  id: string;
  username: string;
  email: string;
  user_type: 'consumer' | 'admin' | 'provider';
  first_name: string;
  last_name: string;
  is_online: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateUserRequest {
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  password: string;
  user_type: 'consumer' | 'admin' | 'provider';
}

export interface UserCardProps {
  user: BackendUser;
}

export interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUserCreated: () => void;
}
