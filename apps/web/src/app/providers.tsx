import { useEffect, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { apiGet } from "@/lib/api";
import { useAuthStore, type SessionUser } from "@/stores/auth";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function SessionSync() {
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    apiGet<{ user: SessionUser }>("/auth/me")
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // Refresh only when the stored user id changes or a new token is issued.
  }, [token, user?.id, setUser]);

  return null;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionSync />
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          className: "font-sans text-sm",
          style: { borderRadius: "12px", border: "1px solid #E3E1D8", background: "#FBFAF6", color: "#151A16" },
        }}
      />
    </QueryClientProvider>
  );
}
