import { QueryClient } from '@tanstack/react-query';

// Parent Mode server cache only. It does NOT replace SQLite for offline use (report §6.1.2).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
    mutations: { retry: 0 }, // AI requests must never auto-retry from the client (report §4.6.2)
  },
});
