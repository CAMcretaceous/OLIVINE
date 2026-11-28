"use client";

import * as React from "react";
import { WarpCarousel, WarpCard } from "@/components/ui/warp-carousel";
import { RainbowButton } from "@/components/ui/rainbow-button";
import { ShaderBackground as HeroShaderBackground } from "@/components/ui/hero-anim-1";
import { fetchDashboardSummary } from "@/services/api";

/* ------------------------------------------------------------------ */
/* Colour palette from OLIVINE design system                           */
/* ------------------------------------------------------------------ */
const MIDNIGHT = "#071426";
const OCEAN    = "#0B1F3A";
const GLASS    = "#153B65";
const ELECTRIC = "#398BFF";
const ICE      = "#72D9F8";
const SOFT_WHITE = "#EAF3FF";

/** Build a 42-stop OLIVINE mesh gradient biased toward a highlight colour. */
function olivineMesh(highlight: string): string[] {
  const base = [MIDNIGHT, OCEAN, GLASS, ELECTRIC, ICE];
  // 6×7 grid: deep corners, brighter centre
  return [
    MIDNIGHT, OCEAN,     OCEAN,     OCEAN,     OCEAN,     MIDNIGHT,
    OCEAN,    GLASS,     GLASS,     GLASS,     GLASS,     OCEAN,
    OCEAN,    GLASS,     highlight, highlight, GLASS,     OCEAN,
    OCEAN,    GLASS,     highlight, highlight, GLASS,     OCEAN,
    OCEAN,    GLASS,     GLASS,     GLASS,     GLASS,     OCEAN,
    MIDNIGHT, OCEAN,     OCEAN,     OCEAN,     OCEAN,     MIDNIGHT,
    MIDNIGHT, MIDNIGHT,  MIDNIGHT,  MIDNIGHT,  MIDNIGHT,  MIDNIGHT,
  ];
}

/** Format a rupee amount: ₹1,750 → "1750", ₹13,250 → "13K". */
function fmtAmount(n: number): { value: string; unit: string } {
  if (n >= 100_000) return { value: (n / 100_000).toFixed(1).replace(/\.0$/, ""), unit: "L" };
  if (n >= 1_000)   return { value: (n / 1_000).toFixed(1).replace(/\.0$/, ""),   unit: "K" };
  return { value: String(Math.round(n)), unit: "" };
}

/* ------------------------------------------------------------------ */
/* Skeleton cards shown while loading                                  */
/* ------------------------------------------------------------------ */
const SKELETON_CARDS: WarpCard[] = [
  {
    title: "Loading…\nplease wait",
    value: "—",
    footer: "Fetching live data",
    detail: "ring",
    numeral: [GLASS, ELECTRIC],
    accent: ELECTRIC,
    glow: ELECTRIC,
    mesh: olivineMesh(GLASS),
  },
  {
    title: "Connecting\nto backend",
    value: "—",
    footer: "SQLite / MySQL",
    detail: "wave",
    numeral: [OCEAN, GLASS],
    accent: GLASS,
    glow: GLASS,
    mesh: olivineMesh(OCEAN),
  },
  {
    title: "OLIVINE\nAI OS",
    value: "—",
    footer: "Your business. Your AI.",
    detail: "slider",
    labels: ["Off", "Live"],
    numeral: [GLASS, ELECTRIC],
    accent: ELECTRIC,
    glow: ELECTRIC,
    mesh: olivineMesh(GLASS),
  },
  {
    title: "Real-time\nData",
    value: "—",
    footer: "Syncing…",
    detail: "cross",
    labels: ["Sync", "in", "out"],
    numeral: [OCEAN, ELECTRIC],
    accent: ELECTRIC,
    glow: ICE,
    mesh: olivineMesh(GLASS),
  },
];

/* ------------------------------------------------------------------ */
/* Build the 4 live WarpCards from a dashboard summary response        */
/* ------------------------------------------------------------------ */
interface DashboardSummary {
  total_customers: number;
  total_orders: number;
  total_products: number;
  total_revenue: number;
  pending_payments: number;
  pending_deliveries: number;
}

function buildCards(d: DashboardSummary): WarpCard[] {
  const rev  = fmtAmount(d.total_revenue);
  const pend = fmtAmount(d.pending_payments);

  return [
    /* ── Card 1: Total Revenue ─────────────────────────────────────── */
    {
      title: "Total\nRevenue",
      value: rev.value,
      unit: rev.unit ? `₹${rev.unit}` : "₹",
      footer: `${d.total_orders} orders closed`,
      detail: "wave",
      numeral: ["#4ade80", "#86efac"],       // green gradient
      accent:  "#4ade80",
      glow:    "#16a34a",
      mesh: [
        "#071426", "#071426", "#0a2a10", "#0a2a10", "#071426", "#071426",
        "#071426", "#0d3b18", "#166534", "#166534", "#0d3b18", "#071426",
        "#0a2a10", "#166534", "#15803d", "#15803d", "#166534", "#0a2a10",
        "#0a2a10", "#166534", "#16a34a", "#4ade80", "#166534", "#0a2a10",
        "#071426", "#0d3b18", "#166534", "#15803d", "#0d3b18", "#071426",
        "#071426", "#071426", "#0a2a10", "#0d3b18", "#071426", "#071426",
        "#071426", "#071426", "#071426", "#071426", "#071426", "#071426",
      ],
    },

    /* ── Card 2: Pending Payments (outstanding balance) ────────────── */
    {
      title: "Pending\nBalance",
      value: pend.value,
      unit: pend.unit ? `₹${pend.unit}` : "₹",
      footer: "Outstanding dues",
      detail: "slider",
      labels: ["Paid", "Owed"],
      // slider position = what fraction of (revenue+pending) is pending
      // We abuse value → parseFloat in the detail renderer, so pass the
      // percentage directly as value and display the ₹ amount as unit label
      numeral: ["#f59e0b", "#fcd34d"],       // amber gradient
      accent:  "#f59e0b",
      glow:    "#b45309",
      mesh: [
        "#071426", "#071426", "#1c1000", "#1c1000", "#071426", "#071426",
        "#071426", "#2d1900", "#78350f", "#78350f", "#2d1900", "#071426",
        "#1c1000", "#78350f", "#92400e", "#92400e", "#78350f", "#1c1000",
        "#1c1000", "#78350f", "#b45309", "#f59e0b", "#78350f", "#1c1000",
        "#071426", "#2d1900", "#78350f", "#92400e", "#2d1900", "#071426",
        "#071426", "#071426", "#1c1000", "#2d1900", "#071426", "#071426",
        "#071426", "#071426", "#071426", "#071426", "#071426", "#071426",
      ],
    },

    /* ── Card 3: Active Customers ──────────────────────────────────── */
    {
      title: "Customers\nActive",
      value: String(d.total_customers),
      footer: `${d.total_products} product${d.total_products !== 1 ? "s" : ""} in catalogue`,
      detail: "ring",
      numeral: [ELECTRIC, ICE],
      accent:  ICE,
      glow:    ELECTRIC,
      mesh: olivineMesh(ELECTRIC),
    },

    /* ── Card 4: Pending Deliveries ────────────────────────────────── */
    {
      title: "Deliveries\nPending",
      value: String(d.pending_deliveries),
      footer: "Scheduled dispatches",
      detail: "cross",
      labels: ["Queue", "in", "out"],
      numeral: ["#e879f9", "#f0abfc"],       // pink/fuchsia gradient
      accent:  "#e879f9",
      glow:    "#a21caf",
      mesh: [
        "#071426", "#071426", "#1a0022", "#1a0022", "#071426", "#071426",
        "#071426", "#2e0040", "#6b21a8", "#6b21a8", "#2e0040", "#071426",
        "#1a0022", "#6b21a8", "#7e22ce", "#7e22ce", "#6b21a8", "#1a0022",
        "#1a0022", "#6b21a8", "#a21caf", "#e879f9", "#6b21a8", "#1a0022",
        "#071426", "#2e0040", "#6b21a8", "#7e22ce", "#2e0040", "#071426",
        "#071426", "#071426", "#1a0022", "#2e0040", "#071426", "#071426",
        "#071426", "#071426", "#071426", "#071426", "#071426", "#071426",
      ],
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

const CARD_TABS = ["dashboard", "payments", "customers", "deliveries"] as const;

export default function WarpCarouselDemo({ onNavigate }: { onNavigate?: (tab: string) => void }) {
  const [cards, setCards] = React.useState<WarpCard[]>(SKELETON_CARDS);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = React.useState<Date | null>(null);

  const load = React.useCallback(async () => {
    try {
      const data: DashboardSummary = await fetchDashboardSummary();
      setCards(buildCards(data));
      setLastUpdated(new Date());
      setError(null);
    } catch (e) {
      setError("Backend unreachable – showing last data");
    }
  }, []);

  /* Initial fetch + auto-refresh every 30 s */
  React.useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div
      className="relative w-full h-full flex flex-col overflow-hidden"
      style={{ minHeight: 420 }}
    >
      {/* Home-only hero shader background */}
      <HeroShaderBackground className="absolute inset-0 pointer-events-none z-0" />
      <div className="absolute inset-0 bg-[#071426]/35 pointer-events-none z-0" />

      {/* Header bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-3 border-b border-[#398BFF]/15 shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-[#EAF3FF] tracking-wide">
            Business Metrics
          </h2>
          <p className="text-[10px] text-[#8EA4C2]">
            Live from OLIVINE database · refreshes every 30 s
          </p>
        </div>
        <div className="flex items-center gap-3">
          {error && (
            <span className="text-[10px] text-amber-400 border border-amber-400/30 bg-amber-400/10 rounded px-2 py-0.5">
              {error}
            </span>
          )}
          {lastUpdated && !error && (
            <span className="text-[10px] text-[#398BFF] border border-[#398BFF]/30 bg-[#398BFF]/10 rounded px-2 py-0.5">
              ● Live · {lastUpdated.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
          )}
          <RainbowButton
            onClick={load}
            className="h-7 px-3 text-[10px]"
          >
            ↺ Refresh
          </RainbowButton>
        </div>
      </div>

      {/* Carousel */}
      <div className="relative z-10 flex-1 min-h-0">
        <WarpCarousel
          cards={cards}
          background="transparent"
          style={{ width: "100%", height: "100%", background: "transparent" }}
          ariaLabel="OLIVINE live business metrics carousel"
          interval={4}
          step={1}
          onCardClick={(idx) => {
            const tab = CARD_TABS[idx];
            if (tab && onNavigate) onNavigate(tab);
          }}
        />
      </div>

      {/* Legend row */}
      <div className="relative z-10 shrink-0 flex justify-center gap-6 pb-3 pt-1">
        {[
          { label: "Revenue",    color: "#4ade80", tab: "dashboard" },
          { label: "Balance",    color: "#f59e0b", tab: "payments" },
          { label: "Customers",  color: ICE,       tab: "customers" },
          { label: "Deliveries", color: "#e879f9", tab: "deliveries" },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => onNavigate?.(item.tab)}
            className="flex items-center gap-1.5 hover:opacity-80 transition-opacity cursor-pointer"
            title={`Go to ${item.label}`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: item.color, boxShadow: `0 0 6px ${item.color}` }}
            />
            <span className="text-[10px] text-[#8EA4C2] hover:text-[#EAF3FF] transition-colors">{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
