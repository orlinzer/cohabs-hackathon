"use client";

import { useState } from "react";

const FALLBACK_IMAGE = "/images/products/fallback.svg";

export function ProductImage({
  src,
  alt,
  size = "md",
}: {
  src?: string | null;
  alt: string;
  size?: "sm" | "md" | "lg";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const candidate = src?.trim() ? src : FALLBACK_IMAGE;
  const resolvedSrc = failedSrc === candidate ? FALLBACK_IMAGE : candidate;

  const sizeClass =
    size === "sm"
      ? "h-11 w-11 rounded-xl"
      : size === "lg"
        ? "h-16 w-16 rounded-2xl"
        : "h-14 w-14 rounded-xl";

  return (
    <div
      className={`shrink-0 overflow-hidden border border-[#E7E2DA] bg-[#FAF8F5] ${sizeClass}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt={alt}
        loading="lazy"
        onError={() => {
          if (resolvedSrc !== FALLBACK_IMAGE) {
            setFailedSrc(candidate);
          }
        }}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
