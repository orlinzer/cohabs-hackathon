"use client";

import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Compass,
  Copy,
  FileText,
  Home,
  MessageCircle,
  Plus,
  Sparkles,
  SprayCan,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import {
  AskAlfredBar,
  CohabsArtwork,
  CohabsSmileyAvatar,
  MemberAvatar,
} from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import {
  deriveHouseStats,
  deriveHouseTickets,
  getShortHouseName,
} from "@/lib/cohabs-app-data";

export default function HomeTabPage() {
  const router = useRouter();
  const {
    house,
    members,
    houseTickets,
    updateProfile,
    showToast,
  } = useCommunity();

  const houseShort = getShortHouseName(house.name);
  const houseMembers = useMemo(
    () => members.filter((m) => m.houseId === house.id),
    [house.id, members],
  );
  const stats = useMemo(
    () => deriveHouseStats(house.id, houseMembers),
    [house.id, houseMembers],
  );
  const tickets = useMemo(() => {
    if (houseTickets.length > 0) {
      return houseTickets.slice(0, 4).map((t) => ({
        id: t.id,
        code: `#${t.id.replace(/^tkt_/i, "")}`,
        title: t.title,
        status: t.status === "closed" ? ("SOLVED" as const) : ("OPEN" as const),
        dateLabel: t.createdAt,
        handler: `${t.category} team`,
      }));
    }
    return deriveHouseTickets(house.name);
  }, [house.name, houseTickets]);

  async function handleOpenHouseMeetups() {
    await updateProfile({ socialScope: "house_only" });
    router.push("/matches");
  }

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Full-bleed House Photo Hero + Overlaid Ask Alfred */}
      <div className="relative -mx-4 -mt-3 h-64 overflow-hidden">
        <CohabsArtwork variant="living-room" className="h-full w-full" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#F8F1E7] to-transparent" />
        <div className="absolute inset-x-4 top-4">
          <AskAlfredBar promptText="Ask Alfred my house services" />
        </div>
      </div>

      {/* Welcome Title */}
      <section className="-mt-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-sm text-[#141413]">Welcome to</p>
            <h1 className="font-serif text-[34px] leading-tight font-normal tracking-tight text-[#141413]">
              {houseShort}
            </h1>
          </div>
          <Link
            href="/explore?tab=houses"
            className="inline-flex items-center gap-1 rounded-full border border-[#DDD5C9] bg-white px-3 py-1.5 text-xs font-medium text-[#141413] hover:border-[#141413]/40"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{house.city}</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Members Horizontal Carousel */}
      <section>
        <Link
          href="/explore?tab=people"
          className="flex items-center justify-between text-sm font-semibold text-[#141413]"
        >
          <span>{houseMembers.length} members</span>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </Link>

        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {houseMembers.slice(0, 12).map((member, index) => (
            <Link
              key={member.id}
              href="/explore?tab=people"
              className="flex w-[66px] shrink-0 flex-col items-center gap-1.5 text-center"
            >
              <MemberAvatar
                id={member.id}
                name={member.name}
                initials={member.avatarInitials}
                size="lg"
                locked={index === 3}
              />
              <span className="w-full truncate font-serif text-xs text-[#141413]">
                {member.name.split(" ")[0]}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* House Live Metrics Hairline Card (Birthdates + Occupancy + Open Tickets) */}
      <section className="grid grid-cols-3 divide-x divide-[#E5DDD0] border-y border-[#E5DDD0] bg-[#FBF6EE]">
        <div className="py-4 text-center">
          <p className="text-[11px] font-medium text-[#141413]">Average age</p>
          <p className="mt-1 font-serif text-3xl font-normal text-[#141413]">
            {stats.averageAge}
          </p>
        </div>
        <div className="py-4 text-center">
          <p className="text-[11px] font-medium text-[#141413]">Nationalities</p>
          <p className="mt-1 font-serif text-3xl font-normal text-[#141413]">
            {stats.nationalitiesCount}
          </p>
        </div>
        <div className="py-4 text-center">
          <p className="text-[11px] font-medium text-[#141413]">Occupancy</p>
          <p className="mt-1 font-serif text-3xl font-normal text-[#141413]">
            {house.occupancyPct ?? 96}%
          </p>
          {house.occupiedRooms && house.totalRooms ? (
            <p className="text-[10px] text-[#6B655D]">
              {house.occupiedRooms}/{house.totalRooms} rooms
            </p>
          ) : null}
        </div>
      </section>

      {/* Top house interests */}
      <section>
        <h2 className="text-sm font-semibold text-[#141413]">
          Top house interests
        </h2>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {stats.topInterests.map((interest) => (
            <span
              key={interest.label}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-serif text-sm text-[#141413] shadow-2xs"
            >
              <span>{interest.label}</span>
              <span aria-hidden="true">{interest.emoji}</span>
            </span>
          ))}
        </div>
      </section>

      {/* House-First Meetup Bridge Card */}
      <section className="rounded-sm bg-[#DCEEE1] p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#2E4A3E]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Cohabs Meetups · In-House
            </span>
            <h2 className="mt-1 font-serif text-lg leading-snug text-[#141413]">
              Match for a cozy dinner or game night at {houseShort}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void handleOpenHouseMeetups()}
            className="cohabs-cta-pill shrink-0 px-3.5 py-2 text-xs"
          >
            House Meetups
          </button>
        </div>
      </section>

      {/* House Quick Links */}
      <section className="divide-y divide-[#E5DDD0] border-y border-[#E5DDD0]">
        {[
          {
            label: "Whatsapp groups",
            icon: MessageCircle,
            tint: "text-[#3D5A45]",
            action: () =>
              showToast(`WhatsApp channels active for ${houseShort}`),
          },
          {
            label: "Discover the neighbourhood",
            icon: Compass,
            tint: "text-[#141413]",
            action: () => router.push("/explore?tab=events"),
          },
          {
            label: "Emergency and key contacts",
            icon: Plus,
            tint: "text-[#E46747]",
            action: () =>
              showToast("House Manager: Théophile · +32 2 588 00 40"),
          },
        ].map(({ label, icon: Icon, tint, action }) => (
          <button
            key={label}
            type="button"
            onClick={action}
            className="flex w-full items-center justify-between py-3.5 text-left transition hover:bg-black/[0.02]"
          >
            <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
              <Icon className={`h-4 w-4 ${tint}`} aria-hidden="true" />
              {label}
            </span>
            <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
          </button>
        ))}
      </section>

      {/* Birthdays */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">Birthdays</h2>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </div>
        <div className="mt-3 flex flex-col gap-3">
          {stats.upcomingBirthdays.map((bday) => (
            <div key={bday.memberId} className="flex items-center gap-3">
              <MemberAvatar
                id={bday.memberId}
                name={bday.name}
                initials={bday.avatarInitials}
                size="sm"
              />
              <p className="text-sm text-[#141413]">
                <span className="font-serif font-semibold">{bday.name}</span>{" "}
                <span className="text-[#6B655D]">· {bday.dateLabel}</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Tickets */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#141413]">Tickets</h2>
          <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {tickets.map((ticket) => (
            <div
              key={ticket.id}
              className="flex flex-col justify-between rounded-sm border border-[#EDE6DA] bg-white p-3.5"
            >
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#6B655D]">
                  <span>{ticket.code}</span>
                  <button
                    type="button"
                    aria-label={`Copy ${ticket.code}`}
                    onClick={() => showToast(`Copied ${ticket.code}`)}
                    className="hover:text-[#141413]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 font-serif text-base leading-snug text-[#141413]">
                  {ticket.title}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      ticket.status === "SOLVED"
                        ? "bg-[#C2E5CE] text-[#141413]"
                        : "bg-[#D9DFEA] text-[#141413]"
                    }`}
                  >
                    {ticket.status}
                  </span>
                  <span className="text-[11px] text-[#6B655D]">
                    {ticket.dateLabel}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2 border-t border-dashed border-[#E5DDD0] pt-3">
                <CohabsSmileyAvatar size="xs" />
                <div className="text-[11px] leading-tight">
                  <p className="text-[#6B655D]">Handled by</p>
                  <p className="font-serif font-medium text-[#141413]">
                    {ticket.handler}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom House Operations Links */}
      <section className="divide-y divide-[#E5DDD0] border-t border-[#E5DDD0]">
        {[
          { label: "Trash schedule", icon: Trash2, href: "/feed" },
          { label: "House rules", icon: BookOpen, href: null },
          { label: "Community guidelines", icon: FileText, href: "/explore" },
          { label: "House services", icon: SprayCan, href: "/account" },
          { label: "Book shared Dinner Kit", icon: CalendarDays, href: "/meetups" },
        ].map(({ label, icon: Icon, href }) =>
          href ? (
            <Link
              key={label}
              href={href}
              className="flex items-center justify-between py-3.5 transition hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
                <Icon className="h-4 w-4 text-[#141413]" aria-hidden="true" />
                {label}
              </span>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </Link>
          ) : (
            <button
              key={label}
              type="button"
              onClick={() =>
                showToast(`House rules synced for ${houseShort}`)
              }
              className="flex w-full items-center justify-between py-3.5 text-left transition hover:bg-black/[0.02]"
            >
              <span className="flex items-center gap-3 font-serif text-base text-[#141413]">
                <Icon className="h-4 w-4 text-[#141413]" aria-hidden="true" />
                {label}
              </span>
              <ChevronRight className="h-4 w-4 text-[#141413]" aria-hidden="true" />
            </button>
          ),
        )}
      </section>
    </div>
  );
}
