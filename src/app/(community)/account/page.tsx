import { Suspense } from "react";
import { ProfilePreferencesClient } from "@/components/profile-preferences-client";

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col gap-5 py-2">
          <div className="mx-auto h-36 w-52 animate-pulse rounded-full bg-[#EFE7DB]" />
          <div className="mx-auto h-11 w-full animate-pulse rounded-full bg-[#E5DDD0]" />
          <div className="h-64 w-full animate-pulse rounded-2xl bg-white/70" />
        </div>
      }
    >
      <ProfilePreferencesClient />
    </Suspense>
  );
}
