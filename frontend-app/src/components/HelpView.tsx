"use client";

import React from "react";
import { BookOpen, CheckCircle2, MessageSquareText, ShieldCheck } from "lucide-react";

const sections = [
  {
    icon: MessageSquareText,
    title: "Describe work naturally",
    text: "Write what happened in your business, including the customer, items, quantities, delivery timing, and any payment.",
  },
  {
    icon: BookOpen,
    title: "Review the proposed plan",
    text: "OLIVINE matches real customer and product records, calculates totals, and flags missing or ambiguous details before anything changes.",
  },
  {
    icon: ShieldCheck,
    title: "Approve before saving",
    text: "No order, payment, or delivery is written until you select Approve & Execute. Completed work is verified and recorded in Activity History.",
  },
];

export const HelpView: React.FC = () => (
  <div className="h-[calc(100vh-4rem)] overflow-y-auto p-4 md:p-8">
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#72D9F8]">Getting started</p>
        <h2 className="mt-2 text-2xl font-bold text-white">Use OLIVINE with confidence</h2>
        <p className="mt-2 max-w-2xl text-sm text-[#8EA4C2]">OLIVINE turns plain-language business activity into a reviewable, safe database operation.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {sections.map(({ icon: Icon, title, text }) => (
          <article key={title} className="liquid-glass-card rounded-2xl p-5">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#398BFF]/15 text-[#72D9F8]"><Icon size={19} /></div>
            <h3 className="font-semibold text-white">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#8EA4C2]">{text}</p>
          </article>
        ))}
      </div>

      <section className="liquid-glass rounded-2xl p-5 md:p-6">
        <h3 className="flex items-center gap-2 font-semibold text-white"><CheckCircle2 className="text-[#72D9F8]" size={18} /> A useful first request</h3>
        <p className="mt-3 rounded-xl border border-[#398BFF]/20 bg-[#071426]/60 p-4 text-sm text-[#EAF3FF]">“Sharma ji ordered 2 lamps and a mirror, deliver Friday, paid half.”</p>
        <p className="mt-3 text-xs leading-5 text-[#8EA4C2]">For unclear names, products, prices, or dates, OLIVINE will ask you to clarify instead of choosing for you.</p>
      </section>
    </div>
  </div>
);
