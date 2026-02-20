import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService, User } from '../utils/api';

interface UserStore {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  setUser: (user: User) => void;
  loadUser: () => Promise<void>;
  createUser: (email: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useUserStore = create<UserStore>((set) => ({
  user: null,
  isLoading: false,
  error: null,

  setUser: (user: User) => {
    set({ user });
    AsyncStorage.setItem('userId', user.id);
  },

  loadUser: async () => {
    set({ isLoading: true, error: null });
    try {
      const userId = await AsyncStorage.getItem('userId');
      if (userId) {
        const user = await apiService.getUser(userId);
        set({ user, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  createUser: async (email: string, name: string) => {
    set({ isLoading: true, error: null });
    try {
      const user = await apiService.createUser(email, name);
      set({ user, isLoading: false });
      await AsyncStorage.setItem('userId', user.id);
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  logout: async () => {
    await AsyncStorage.removeItem('userId');
    set({ user: null });
  },
}));
