import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { PantryProvider } from "@/components/pantry-provider";

export default function PantryLayout({ children }: { children: ReactNode }) {
  return (
    <PantryProvider>
      <AppShell>{children}</AppShell>
    </PantryProvider>
  );
}
