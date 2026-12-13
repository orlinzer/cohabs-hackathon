import Link from "next/link";
import { Suspense } from "react";
import { logoutAction } from "@/app/actions/auth";
import { AdminConsoleClient } from "@/components/admin-console-client";
import { requireRole } from "@/lib/auth";
import { getOwnerAdminEmail, listAllUsers } from "@/lib/auth-service";
import { getAdminCommunityOverview } from "@/lib/community-store";

async function AdminContent() {
  const currentUser = await requireRole("admin");
  const [users, overview] = await Promise.all([
    listAllUsers(),
    getAdminCommunityOverview(),
  ]);

  const serializedUsers = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B655D]">
        <Link href="/account" className="font-serif hover:text-[#141413]">
          &larr; Back to You
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/feed"
            className="cohabs-outline-pill bg-white px-3 py-1.5 font-medium"
          >
            App Feed
          </Link>
          <Link
            href="/login?switch=1"
            className="cohabs-outline-pill bg-white px-3 py-1.5 font-medium"
          >
            Switch user
          </Link>
          <form action={logoutAction}>
            <button
              type="submit"
              className="cohabs-outline-pill bg-white px-3 py-1.5 font-medium"
            >
              Sign out ({currentUser.email})
            </button>
          </form>
        </div>
      </div>

      <AdminConsoleClient
        currentUserId={currentUser.id}
        ownerEmail={getOwnerAdminEmail()}
        initialUsers={serializedUsers}
        initialHouses={overview.houses}
        initialMembers={overview.members}
        initialMeetups={overview.meetups}
        initialParticipants={overview.participants}
        initialHealth={overview.health}
      />
    </div>
  );
}

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-[#F8F1E7] text-[#141413]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl px-4 py-12">
            <div className="h-80 w-full animate-pulse rounded-sm border border-[#E5DDD0] bg-white" />
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </div>
  );
}
