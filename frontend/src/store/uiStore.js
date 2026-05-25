import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useUIStore = create(
  persist(
    (set) => ({
      // Theme
      theme: 'light', // 'light' | 'dark'
      toggleTheme: () =>
        set((state) => {
          const newTheme = state.theme === 'light' ? 'dark' : 'light';
          document.documentElement.classList.toggle('dark', newTheme === 'dark');
          return { theme: newTheme };
        }),
      // Pure side-effect: read persisted theme and apply the CSS class.
      // Must NOT call set() here – returning `state` from set() triggers a
      // Zustand re-render loop and causes every subscriber to re-render.
      initTheme: () => {
        const { theme } = useUIStore.getState();
        document.documentElement.classList.toggle('dark', theme === 'dark');
      },

      // Sidebar
      sidebarOpen: true,
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      // Mobile sidebar
      mobileSidebarOpen: false,
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
    }),
    {
      name: 'gems-ui',
      partialize: (state) => ({ theme: state.theme, sidebarOpen: state.sidebarOpen }),
    }
  )
);

export default useUIStore;
