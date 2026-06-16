import { create } from 'zustand';
import type { Employee, UserRole } from '@/types';
import { employees, getCurrentUser, setCurrentUser as saveCurrentUser } from '@/utils/mock';

interface AuthState {
  currentUser: Employee | null;
  isAuthenticated: boolean;
  login: (userId: string) => void;
  logout: () => void;
  switchUser: (userId: string) => void;
  hasPermission: (roles: UserRole[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: null,
  isAuthenticated: false,

  login: (userId: string) => {
    const user = employees.find((e) => e.id === userId);
    if (user) {
      saveCurrentUser(userId);
      set({ currentUser: user, isAuthenticated: true });
    }
  },

  logout: () => {
    localStorage.removeItem('currentUserId');
    set({ currentUser: null, isAuthenticated: false });
  },

  switchUser: (userId: string) => {
    const user = employees.find((e) => e.id === userId);
    if (user) {
      saveCurrentUser(userId);
      set({ currentUser: user });
    }
  },

  hasPermission: (roles: UserRole[]) => {
    const user = get().currentUser;
    return user ? roles.includes(user.role) : false;
  },
}));

export const initAuth = () => {
  const user = getCurrentUser();
  useAuthStore.setState({ currentUser: user, isAuthenticated: true });
};
