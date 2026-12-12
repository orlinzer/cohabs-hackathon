"use client";

import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Download,
  QrCode as QrCodeIcon,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useRef, useSyncExternalStore } from "react";
import { Logo } from "@/components/hackathon/logo";
import { QrCode } from "@/components/hackathon/qr-code";
import { Wordmark } from "@/components/hackathon/wordmark";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

const RUBRIC_CRITERIA = [
  {
    label: "Business & Member Impact",
    weight: 30,
    note: "Stay-length retention lift + zero-pressure social connection",
  },
  {
    label: "Innovation & Creativity",
    weight: 25,
    note: "Proactive Alfred AI micro-groups + Real Local Partner Perks",
  },
  {
    label: "Execution & Demonstration",
    weight: 20,
    note: "Live PostgreSQL persistence, /onboarding wizard & single Sign-Up QR",
  },
  {
    label: "Feasibility & Scalability",
    weight: 15,
    note: "24 houses across 6 cities with push caps & admin house assignment",
  },
  {
    label: "Pitch & Storytelling",
    weight: 10,
    note: "5/7 member interview insight inside native Cohabs editorial UI",
  },
];

const emptySubscribe = () => () => {};

export function PitchScreenClient() {
  const qrWrapperRef = useRef<HTMLDivElement | null>(null);
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => "https://cohabs-hackathon-2dp2h.ondigitalocean.app",
  );

  const signupUrl = `${origin}/signup`;

  function handleDownloadQrPng() {
    const svg = qrWrapperRef.current?.querySelector("svg");
    if (!svg) {
      return;
    }
    const serialized = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([serialized], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const size = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const pngUrl = canvas.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = pngUrl;
        link.download = "cohabs-meetups-signup-qr.png";
        link.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }

  return (
    <div className="min-h-screen bg-[#F8F1E7] px-4 py-8 text-[#141413]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        {/* Top Bar with Official @hackathon/ui Logo & Wordmark */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DDD0] pb-5">
          <div className="flex items-center gap-4">
            <Logo variant="compact" tone="black" />
            <Wordmark size="lg" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="live" dot pulse>
              Live Interactive Pitch
            </Badge>
            <Link
              href="/matches"
              className="cohabs-cta-pill inline-flex h-9 items-center gap-1.5 px-4 text-xs"
            >
              Open Resident App
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin"
              className="cohabs-outline-pill inline-flex h-9 items-center gap-1.5 bg-white px-4 text-xs"
            >
              Community Ops Radar
            </Link>
          </div>
        </header>

        {/* Hero Narrative + Live QR Grid */}
        <div className="grid gap-6 md:grid-cols-[1.25fr_0.95fr]">
          <div className="flex flex-col gap-4">
            <Card corners="diagonal" className="bg-white">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="warning">5 / 7 Member Survey Finding</Badge>
                  <Badge tone="success">Zero-Host AI Matching</Badge>
                </div>
                <CardTitle className="mt-2 font-serif text-3xl leading-tight font-normal tracking-tight text-[#141413]">
                  Cohabs Meetups: End Loneliness Without Anyone Having to Play Event Planner
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <p className="text-sm leading-relaxed text-[#5E5A54]">
                  In our resident interviews,{" "}
                  <strong className="text-[#141413]">5 out of 7 members</strong>{" "}
                  said they want closer house &amp; neighborhood connections but
                  never initiate plans because it feels awkward or takes too
                  much coordination. Passive Clubs don&apos;t solve this—{" "}
                  <strong className="text-[#141413]">
                    proactive, low-friction Meetup matching
                  </strong>{" "}
                  does.
                </p>

                <Separator />

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Cpu className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
                      3-Stage Alfred Engine
                    </p>
                    <p className="mt-1 text-xs text-[#5E5A54]">
                      Embedding similarity + exact{" "}
                      <code>0.40/0.30/0.20/0.10</code> hybrid score + budget
                      limits, excluding RSVP slot conflicts.
                    </p>
                  </div>

                  <div className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Users className="h-4 w-4 text-[#C85A32]" aria-hidden="true" />
                      Optimal 6–8 Group Size
                    </p>
                    <p className="mt-1 text-xs text-[#5E5A54]">
                      Big enough to take social pressure off any single member,
                      small enough for real conversation + Show-Up Lock-In.
                    </p>
                  </div>

                  <div className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Video className="h-4 w-4 text-[#3D5A45]" aria-hidden="true" />
                      3-Way Social Scope
                    </p>
                    <p className="mt-1 text-xs text-[#5E5A54]">
                      House Only cozy dinners, City-Wide across 24 houses, or
                      Global Virtual hangouts with instant Jitsi rooms.
                    </p>
                  </div>

                  <div className="rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <TrendingUp className="h-4 w-4 text-[#C85A32]" aria-hidden="true" />
                      Retention Impact (Leases)
                    </p>
                    <p className="mt-1 text-xs text-[#5E5A54]">
                      Tracks stay-length lift between engaged Meetup residents
                      and flags{" "}
                      <strong className="text-[#141413]">
                        &le; 60-day lease renewals
                      </strong>{" "}
                      for Community Managers.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Navigation Strips */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Link
                href="/matches"
                className="flex items-center justify-between rounded-sm border border-[#E5DDD0] bg-white px-3 py-2.5 text-xs font-semibold hover:border-[#141413]"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#3D5A45]" />
                  Meetups Feed
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/perks"
                className="flex items-center justify-between rounded-sm border border-[#E5DDD0] bg-white px-3 py-2.5 text-xs font-semibold hover:border-[#141413]"
              >
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#C85A32]" />
                  Perks
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/account"
                className="flex items-center justify-between rounded-sm border border-[#E5DDD0] bg-white px-3 py-2.5 text-xs font-semibold hover:border-[#141413]"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#3D5A45]" />
                  Guardrails
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/admin"
                className="flex items-center justify-between rounded-sm border border-[#E5DDD0] bg-white px-3 py-2.5 text-xs font-semibold hover:border-[#141413]"
              >
                <span className="flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#141413]" />
                  Ops Radar
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Single Universal Sign-Up QR Card */}
          <Card corners="all" className="flex flex-col justify-between bg-white">
            <CardHeader className="items-center text-center">
              <Badge tone="info">
                <QrCodeIcon className="h-3 w-3" aria-hidden="true" />
                Scan on Your Phone Now
              </Badge>
              <CardTitle className="mt-2 font-serif text-2xl font-normal text-[#141413]">
                Scan to Create Your Account
              </CardTitle>
              <p className="text-xs text-[#5E5A54]">
                Every attendee scans this single QR code to register their own
                user and get randomly placed in{" "}
                <strong>Cohabs Flagey 10</strong> or{" "}
                <strong>Cohabs Jourdan 20</strong>.
              </p>
            </CardHeader>

            <CardContent className="flex flex-col items-center gap-4">
              <div
                ref={qrWrapperRef}
                className="rounded-sm border border-[#E5DDD0] bg-white p-3 shadow-xs"
              >
                <QrCode
                  value={signupUrl}
                  size={236}
                  level="Q"
                  title="Sign up for Cohabs Meetups QR Code"
                />
              </div>

              <div className="w-full rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] px-3 py-2 text-center font-mono text-[11px] text-[#5E5A54] break-all">
                {signupUrl}
              </div>

              <div className="flex w-full flex-col gap-2">
                <Link
                  href="/signup"
                  className="cohabs-cta-pill inline-flex h-11 w-full items-center justify-center gap-2 px-4 text-sm"
                >
                  Open Sign-Up Flow
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={handleDownloadQrPng}
                  className="cohabs-outline-pill inline-flex h-10 w-full items-center justify-center gap-2 bg-[#FAF8F5] px-4 text-xs font-semibold"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download High-Res QR (PNG)
                </button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Impact & Evaluation Alignment */}
        <Card className="bg-white">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-serif text-lg font-normal text-[#141413]">
                Evaluation Alignment
              </CardTitle>
              <Badge tone="info">Member Experience · Business Impact</Badge>
            </div>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {RUBRIC_CRITERIA.map((criterion) => (
              <div
                key={criterion.label}
                className="flex flex-col justify-between rounded-sm border border-[#E5DDD0] bg-[#FAF8F5] p-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold text-[#141413]">
                    <span>{criterion.label}</span>
                    <span>{criterion.weight}%</span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#5E5A54]">
                    {criterion.note}
                  </p>
                </div>
                <div className="mt-2">
                  <Progress value={criterion.weight * 3} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DDD0] pt-4 text-xs text-[#5E5A54]">
          <Logo variant="primary" tone="black" className="h-6 w-auto" />
          <span>
            Built with @hackathon/ui + Gemini Hybrid Matching + Next.js 16 +
            Drizzle Postgres
          </span>
        </footer>
      </div>
    </div>
  );
}
