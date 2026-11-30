// Shared marketplace platform configuration with SVG icons
import React from "react";

export const PLATFORMS = [
  { key: "shopee" as const, label: "Shopee" },
  { key: "mercado_livre" as const, label: "Mercado Livre" },
  { key: "amazon" as const, label: "Amazon" },
  { key: "magalu" as const, label: "Magalu" },
] as const;

export type PlatformKey = typeof PLATFORMS[number]["key"];

export const PLATFORM_COLORS: Record<string, string> = {
  shopee: "#EE4D2D",
  mercado_livre: "#FFE600",
  amazon: "#FF9900",
  magalu: "#0086FF",
};

export const PLATFORM_BG: Record<string, string> = {
  shopee: "bg-[#EE4D2D]/10 text-[#EE4D2D] border-[#EE4D2D]/25",
  mercado_livre: "bg-[#FFE600]/15 text-[#A68B00] border-[#FFE600]/35",
  amazon: "bg-[#FF9900]/10 text-[#C77B05] border-[#FF9900]/25",
  magalu: "bg-[#0086FF]/10 text-[#0068C8] border-[#0086FF]/25",
};

// SVG platform icons (16x16 inline)
export function PlatformIcon({ platform, size = 16 }: { platform: string; size?: number }) {
  const color = PLATFORM_COLORS[platform] || "#888";
  const s = size;

  switch (platform) {
    case "shopee":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <rect width="24" height="24" rx="6" fill={color} fillOpacity={0.15} />
          <path d="M12 4C9.5 4 7.5 5.8 7.5 8v.5h1.2V8c0-1.65 1.5-3 3.3-3s3.3 1.35 3.3 3v.5h1.2V8c0-2.2-2-4-4.5-4z" fill={color} />
          <path d="M6 9.5C5.45 9.5 5 10 5 10.5v7C5 19.43 6.57 21 8.5 21h7c1.93 0 3.5-1.57 3.5-3.5v-7c0-.5-.45-1-1-1H6z" fill={color} />
          <path d="M12 13.5c-1.38 0-2.5-.9-2.5-2h1.2c0 .5.58.8 1.3.8s1.3-.3 1.3-.8h1.2c0 1.1-1.12 2-2.5 2z" fill="white" />
        </svg>
      );
    case "mercado_livre":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <rect width="24" height="24" rx="6" fill="#FFE600" fillOpacity={0.2} />
          <path d="M12 4C7.58 4 4 7.58 4 12s3.58 8 8 8 8-3.58 8-8-3.58-8-8-8zm0 14.4A6.4 6.4 0 1 1 18.4 12 6.41 6.41 0 0 1 12 18.4z" fill="#2D3277" />
          <path d="M8.5 14c0-1.93 1.57-3.5 3.5-3.5s3.5 1.57 3.5 3.5" stroke="#2D3277" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <circle cx="9.5" cy="11" r="1" fill="#2D3277" />
          <circle cx="14.5" cy="11" r="1" fill="#2D3277" />
        </svg>
      );
    case "amazon":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <rect width="24" height="24" rx="6" fill={color} fillOpacity={0.12} />
          <path d="M6.5 14.5c0 0 3 2.5 5.5 2.5s5.5-2.5 5.5-2.5" stroke={color} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <path d="M15.5 14v3l2-1.5" stroke={color} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M8 12c0-2.2 1.8-4 4-4s4 1.8 4 4" stroke="#333" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          <circle cx="10" cy="10.5" r=".8" fill="#333" />
          <circle cx="14" cy="10.5" r=".8" fill="#333" />
        </svg>
      );
    case "magalu":
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <rect width="24" height="24" rx="6" fill={color} fillOpacity={0.12} />
          <circle cx="12" cy="10" r="4" fill={color} />
          <path d="M12 14c-3 0-5.5 1.5-5.5 3.5V19h11v-1.5c0-2-2.5-3.5-5.5-3.5z" fill={color} />
          <circle cx="12" cy="10" r="2" fill="white" fillOpacity={0.3} />
        </svg>
      );
    default:
      return (
        <svg width={s} height={s} viewBox="0 0 24 24" fill="none">
          <rect width="24" height="24" rx="6" fill="#888" fillOpacity={0.15} />
          <circle cx="12" cy="12" r="5" stroke="#888" strokeWidth="1.5" fill="none" />
        </svg>
      );
  }
}

export function PlatformBadge({ platform, size = 16 }: { platform: string; size?: number }) {
  const label = PLATFORMS.find((p) => p.key === platform)?.label || platform;
  const bgClass = PLATFORM_BG[platform] || "bg-muted text-muted-foreground border-border";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold ${bgClass}`}>
      <PlatformIcon platform={platform} size={size} />
      {label}
    </span>
  );
}
