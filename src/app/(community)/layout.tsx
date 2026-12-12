import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { CommunityProvider } from "@/components/community-provider";
import { requireAuth } from "@/lib/auth";

async function CommunityAuthGate({ children }: { children: ReactNode }) {
  const user = await requireAuth();

  return (
    <CommunityProvider
      initialUser={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }}
    >
      <AppShell>{children}</AppShell>
    </CommunityProvider>
  );
}

export default function CommunityLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8F1E7] px-4 py-8">
          <div className="mx-auto max-w-md space-y-4">
            <div className="h-14 animate-pulse rounded-2xl border border-[#E5DDD0] bg-white" />
            <div className="h-44 animate-pulse rounded-2xl border border-[#E5DDD0] bg-white" />
            <div className="h-44 animate-pulse rounded-2xl border border-[#E5DDD0] bg-white" />
          </div>
        </div>
      }
    >
      <CommunityAuthGate>{children}</CommunityAuthGate>
    </Suspense>
  );
}
