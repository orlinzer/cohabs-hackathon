"use client";

import { UserPlus } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { useCommunity } from "@/components/community-provider";
import {
  AVAILABILITY_SLOTS,
  INTEREST_OPTIONS,
  type AvailabilitySlot,
} from "@/lib/community-types";

function JoinHouseContent() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const { joinHouse, showToast } = useCommunity();

  const initialCode =
    typeof params?.code === "string" ? decodeURIComponent(params.code) : "";

  const [inviteCode, setInviteCode] = useState(initialCode);
  const [name, setName] = useState("");
  const [room, setRoom] = useState("Room 1");
  const [interests, setInterests] = useState<string[]>([
    "Cooking",
    "Coffee",
    "Running",
  ]);
  const [availability, setAvailability] = useState<AvailabilitySlot[]>([
    "fri_eve",
    "sat_morn",
  ]);
  const [submitting, setSubmitting] = useState(false);

  function toggleInterest(tag: string) {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  function toggleSlot(slot: AvailabilitySlot) {
    setAvailability((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot],
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!inviteCode.trim() || !name.trim()) {
      return;
    }
    setSubmitting(true);
    try {
      const result = await joinHouse({
        inviteCode: inviteCode.trim(),
        name: name.trim(),
        room: room.trim() || "Room 1",
        interests,
        availability,
      });
      if (!result) {
        showToast("Invite code not found. Check the code and try again.");
        return;
      }
      router.push("/matches");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E7E2DA] bg-white p-5 shadow-xs">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#3D5A45]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#3D5A45]">
        <UserPlus className="h-3 w-3" aria-hidden="true" />
        House Invite
      </div>
      <h1 className="mt-2 text-xl font-semibold text-[#1C1917]">
        Join a Cohabs House
      </h1>
      <p className="mt-1 text-xs text-[#57534E]">
        Pick a few interests &amp; free slots to see matched micro-groups in
        seconds.
      </p>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-4 flex flex-col gap-3"
      >
        <label className="flex flex-col gap-1 text-xs font-medium text-[#1C1917]">
          Invite Code
          <input
            type="text"
            required
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
            placeholder="FLAGEY-2026"
            className="h-10 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 font-mono text-xs uppercase text-[#1C1917] focus:border-[#C85A32] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex flex-col gap-1 text-xs font-medium text-[#1C1917]">
            Your Name
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Clara"
              className="h-10 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-xs text-[#1C1917] focus:border-[#C85A32] focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-[#1C1917]">
            Room
            <input
              type="text"
              value={room}
              onChange={(event) => setRoom(event.target.value)}
              placeholder="Room 6"
              className="h-10 rounded-xl border border-[#E7E2DA] bg-[#FAF8F5] px-3 text-xs text-[#1C1917] focus:border-[#C85A32] focus:outline-none"
            />
          </label>
        </div>

        <div>
          <p className="text-xs font-medium text-[#1C1917]">Interests</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {INTEREST_OPTIONS.slice(0, 8).map((tag) => {
              const active = interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    active
                      ? "border-[#3D5A45] bg-[#3D5A45] text-white"
                      : "border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E]"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-[#1C1917]">Free Slots</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {AVAILABILITY_SLOTS.slice(3, 9).map((slot) => {
              const active = availability.includes(slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => toggleSlot(slot.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    active
                      ? "border-[#C85A32] bg-[#C85A32] text-white"
                      : "border-[#E7E2DA] bg-[#FAF8F5] text-[#57534E]"
                  }`}
                >
                  {slot.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex h-11 items-center justify-center rounded-xl bg-[#C85A32] px-4 text-xs font-semibold text-white transition hover:bg-[#B24E2A] disabled:opacity-60"
        >
          {submitting ? "Joining house..." : "Join House & See Matches"}
        </button>
      </form>
    </div>
  );
}

export default function JoinInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 w-full animate-pulse rounded-2xl border border-[#E7E2DA] bg-white" />
      }
    >
      <JoinHouseContent />
    </Suspense>
  );
}
