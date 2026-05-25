import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,

      setUser: (user) => set({ user }),

      setTokens: (accessToken, refreshToken) =>
        set({ accessToken, refreshToken }),

      setAuth: (user, accessToken, refreshToken) =>
        set({ user, accessToken, refreshToken, isAuthenticated: true }),

      clearAuth: () =>
        set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false }),

      setLoading: (isLoading) => set({ isLoading }),

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      // Role checks
      hasRole: (...roles) => {
        const { user } = get();
        return user ? roles.includes(user.role) : false;
      },

      isAdmin: () => get().user?.role === 'super_admin',
      isCoordinator: () => ['super_admin', 'gad_coordinator'].includes(get().user?.role),
      canWrite: () => ['super_admin', 'gad_coordinator', 'office_encoder', 'dean_admin'].includes(get().user?.role),
      canDelete: () => ['super_admin', 'gad_coordinator'].includes(get().user?.role),
      canApprove: () => ['super_admin', 'gad_coordinator'].includes(get().user?.role),
      canManageUsers: () => get().user?.role === 'super_admin',
      canViewAudit: () => ['super_admin', 'gad_coordinator'].includes(get().user?.role),
    }),
    {
      name: 'gems-auth',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;
