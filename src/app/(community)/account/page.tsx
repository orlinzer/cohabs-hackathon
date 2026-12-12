import { Suspense } from "react";
import { AccountAuthCard } from "@/components/account-auth-card";
import { ProfilePreferencesClient } from "@/components/profile-preferences-client";

export default function AccountPage() {
  return (
    <div className="flex flex-col gap-4">
      <ProfilePreferencesClient />
      <Suspense
        fallback={
          <div className="h-28 w-full animate-pulse rounded-2xl border border-[#E7E2DA] bg-white" />
        }
      >
        <AccountAuthCard />
      </Suspense>
    </div>
  );
}
