"use client";

import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Search,
  Sparkles,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { PerkHeroArtwork, PerkLogoBadge } from "@/components/cohabs-ui";
import { useCommunity } from "@/components/community-provider";
import {
  COHABS_PERKS_CATALOG,
  getPerkById,
  getPerkEstimatedCostEur,
  getPerksForCity,
  PERK_FILTER_GROUPS,
  recommendPerksForMember,
  type CohabsPerkRecord,
  type PerkFilterGroup,
} from "@/lib/cohabs-perks";
import {
  formatEstimatedCostLabel,
  formatScheduledWithDate,
} from "@/lib/matcher";

function PerksPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedPerkId = searchParams.get("perk");
  const filterParam = searchParams.get("filter");

  const { house, activeMember, createMeetup, showToast } = useCommunity();

  const [activeGroup, setActiveGroup] = useState<PerkFilterGroup>(
    filterParam === "for_you" ? "For You" : "All",
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [launchingId, setLaunchingId] = useState<string | null>(null);

  const cityPerks = useMemo(
    () => getPerksForCity(house.city),
    [house.city],
  );

  const selectedPerk = useMemo(
    () => (selectedPerkId ? getPerkById(selectedPerkId) : undefined),
    [selectedPerkId],
  );

  const recommendations = useMemo(
    () =>
      recommendPerksForMember(
        activeMember,
        house.city,
        cityPerks.length || COHABS_PERKS_CATALOG.length,
      ),
    [activeMember, cityPerks.length, house.city],
  );

  const recMap = useMemo(
    () => new Map(recommendations.map((r) => [r.perk.id, r])),
    [recommendations],
  );

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base =
      activeGroup === "For You"
        ? recommendations.map((r) => r.perk)
        : cityPerks.filter((p) =>
            activeGroup === "All" ? true : p.filterGroup === activeGroup,
          );

    if (!q) {
      return base;
    }
    return base.filter((p) =>
      `${p.name} ${p.category} ${p.offerHeadline} ${p.description}`
        .toLowerCase()
        .includes(q),
    );
  }, [activeGroup, cityPerks, query, recommendations]);

  async function handleCopyPromo(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Copied promo code: ${code}`);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      showToast(`Promo code: ${code}`);
    }
  }

  async function handleLaunchPerkMeetup(perk: CohabsPerkRecord) {
    setLaunchingId(perk.id);
    try {
      const tpl = perk.suggestedMeetup;
      const created = await createMeetup({
        title: tpl.title,
        activityTag: tpl.activityTag,
        cohabsCategory: tpl.cohabsCategory,
        description: `${tpl.description} · Cohabs Perk: ${perk.offerHeadline}${perk.promoCode ? ` (Code: ${perk.promoCode})` : ""}`,
        timeSlot: tpl.timeSlot,
        scheduledLabel: formatScheduledWithDate(tpl.scheduledLabel, tpl.timeSlot),
        location: tpl.location,
        houseId: house.id,
        minParticipants: tpl.minParticipants,
        maxParticipants: tpl.maxParticipants,
        origin: "member_meetup",
        partnerPerkId: perk.id,
        estimatedCostEur: getPerkEstimatedCostEur(perk),
      });
      if (created?.id) {
        router.push(
          `/meetups?tab=meetups&focus=${encodeURIComponent(created.id)}`,
        );
      } else {
        router.push("/meetups?tab=meetups");
      }
    } finally {
      setLaunchingId(null);
    }
  }

  /* ==============================================================
   * PERK DETAIL VIEW (Screenshots 00.46.24 – 00.51.54)
   * ============================================================ */
  if (selectedPerk) {
    const rec = recMap.get(selectedPerk.id);
    return (
      <div className="flex flex-col gap-5 pb-6">
        <div className="relative -mx-4 -mt-3 h-72 overflow-hidden">
          <PerkHeroArtwork perk={selectedPerk} className="h-full w-full" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#F8F1E7] to-transparent" />
          <Link
            href="/perks"
            aria-label="Back to all perks"
            className="absolute top-4 left-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#141413] shadow-sm backdrop-blur-xs"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>

        <section className="-mt-4 text-center">
          <div className="flex justify-center">
            <PerkLogoBadge perk={selectedPerk} size="lg" />
          </div>
          <h1 className="mt-3 font-serif text-[26px] leading-snug font-normal text-[#141413]">
            {selectedPerk.name}
          </h1>
          <p className="mt-0.5 text-sm text-[#6B655D]">
            {selectedPerk.category}
          </p>
          <p className="mx-auto mt-4 max-w-sm font-serif text-lg leading-snug text-[#141413]">
            {selectedPerk.offerHeadline}
          </p>

          {selectedPerk.promoCode ? (
            <button
              type="button"
              onClick={() => void handleCopyPromo(selectedPerk.promoCode!)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#141413] bg-[#D9DFEA] px-4 py-1.5 text-xs font-semibold text-[#141413]"
            >
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              Code: <span className="font-mono">{selectedPerk.promoCode}</span>
              {copiedCode === selectedPerk.promoCode ? (
                <Check className="h-3.5 w-3.5 text-[#2E4A3E]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          ) : null}
        </section>

        <section className="border-y border-[#E5DDD0] py-4">
          <p className="text-sm leading-relaxed text-[#141413]">
            {selectedPerk.description}
          </p>
        </section>

        <section>
          <h2 className="text-sm font-semibold text-[#141413]">Offer terms</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[#6B655D]">
            {selectedPerk.offerTerms.map((term) => (
              <li key={term}>{term}</li>
            ))}
          </ul>
        </section>

        {/* Perk-Powered Meetup Card */}
        <section className="rounded-sm bg-[#DCEEE1] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#141413]">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Turn This Perk Into a Meetup · {rec?.score ?? 80}% fit
              </span>
              <h2 className="mt-2 font-serif text-lg leading-snug text-[#141413]">
                {selectedPerk.suggestedMeetup.title}
              </h2>
              <p className="mt-1 text-xs text-[#354039]">
                {formatScheduledWithDate(
                  selectedPerk.suggestedMeetup.scheduledLabel,
                  selectedPerk.suggestedMeetup.timeSlot,
                )}{" "}
                · {selectedPerk.suggestedMeetup.location} ·{" "}
                {selectedPerk.suggestedMeetup.minParticipants}–
                {selectedPerk.suggestedMeetup.maxParticipants} residents ·{" "}
                {formatEstimatedCostLabel(getPerkEstimatedCostEur(selectedPerk))}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xs text-[#141413]">
            {selectedPerk.suggestedMeetup.description}
          </p>
          <button
            type="button"
            disabled={launchingId === selectedPerk.id}
            onClick={() => void handleLaunchPerkMeetup(selectedPerk)}
            className="cohabs-outline-pill mt-3 h-10 w-full bg-white text-sm font-semibold"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {launchingId === selectedPerk.id
              ? "Launching Perk Meetup..."
              : "Launch Perk Meetup With Neighbors"}
          </button>
        </section>

        <button
          type="button"
          disabled
          title="Partner links are disabled in the hackathon demo"
          className="cohabs-outline-pill h-12 w-full cursor-not-allowed px-5 text-sm opacity-60"
        >
          <span>Visit website (disabled in demo)</span>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  /* ==============================================================
   * PERKS LIST VIEW (Screenshots 00.45.45 – 00.46.06)
   * ============================================================ */
  return (
    <div className="flex flex-col gap-4 pb-6">
      <header className="flex items-center justify-between pt-1">
        <Link
          href="/account"
          aria-label="Back to You"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </Link>
        <h1 className="font-serif text-[22px] font-normal text-[#141413]">
          Perks
        </h1>
        <button
          type="button"
          aria-label="Search perks"
          onClick={() => setSearchOpen((prev) => !prev)}
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#141413] hover:bg-black/5"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {searchOpen ? (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${cityPerks.length} partners (Animo, Padel, Tanto, BUDDY...)`}
          className="h-10 w-full rounded-full border border-[#DDD5C9] bg-white px-4 text-xs text-[#141413] focus:border-[#141413] focus:outline-none"
        />
      ) : null}

      <div className="flex gap-2 overflow-x-auto pb-1">
        {PERK_FILTER_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setActiveGroup(group)}
            className={`px-3.5 py-1.5 text-xs ${
              activeGroup === group
                ? "cohabs-filter-pill-active"
                : "cohabs-filter-pill bg-white"
            }`}
          >
            {group === "All"
              ? `All (${cityPerks.length})`
              : group === "For You"
                ? "For You ✨"
                : group}
          </button>
        ))}
      </div>

      <div className="divide-y divide-[#E5DDD0]">
        {filteredList.map((perk) => {
          const rec = recMap.get(perk.id);
          return (
            <article key={perk.id} className="flex flex-col gap-3 py-5 first:pt-2">
              <Link
                href={`/perks?perk=${encodeURIComponent(perk.id)}`}
                className="block overflow-hidden rounded-sm border border-[#E5DDD0]"
              >
                <PerkHeroArtwork perk={perk} className="h-44 w-full" />
              </Link>

              <Link
                href={`/perks?perk=${encodeURIComponent(perk.id)}`}
                className="flex items-start gap-3"
              >
                <PerkLogoBadge perk={perk} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-serif text-lg leading-snug text-[#141413]">
                      {perk.name}
                    </h2>
                    {rec && rec.score >= 70 ? (
                      <span className="shrink-0 rounded-full bg-[#DCEEE1] px-2 py-0.5 text-[10px] font-semibold text-[#141413]">
                        {rec.score}% fit
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-sm text-[#141413]">
                    {perk.listSummary}
                  </p>
                </div>
              </Link>

              <div className="flex items-center justify-between gap-2 rounded-sm bg-[#FBF6EE] px-3 py-2 border border-[#E5DDD0]">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-[#2E4A3E]">
                    Suggested Meetup · {perk.suggestedMeetup.scheduledLabel}
                  </p>
                  <p className="truncate font-serif text-sm text-[#141413]">
                    {perk.suggestedMeetup.title}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={launchingId === perk.id}
                  onClick={() => void handleLaunchPerkMeetup(perk)}
                  className="cohabs-cta-pill shrink-0 px-3 py-1.5 text-xs"
                >
                  {launchingId === perk.id ? "Creating..." : "Plan Meetup"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function PerksPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 w-full animate-pulse rounded-sm border border-[#E5DDD0] bg-white" />
      }
    >
      <PerksPageContent />
    </Suspense>
  );
}
