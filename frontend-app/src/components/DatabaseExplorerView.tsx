"use client";

import React, { useEffect, useState } from "react";
import { Database, ShieldCheck, Link2 } from "lucide-react";
import { fetchSchema, fetchHealth } from "@/services/api";

interface DatabaseExplorerProps {
  onNavigate?: (tab: string) => void;
}

export const DatabaseExplorerView: React.FC<DatabaseExplorerProps> = ({ onNavigate }) => {
  const [schema, setSchema] = useState<any>(null);
  const [dbInfo, setDbInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchSchema(), fetchHealth()])
      .then(([s, h]) => {
        setSchema(s);
        setDbInfo(h.database);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-wide">Database Explorer</h2>
          <p className="text-xs text-[#8EA4C2]">Live relational schema inspection and referential integrity</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#398BFF]/10 border border-[#398BFF]/30 text-xs text-[#72D9F8]">
            <Database size={15} />
            <span>{dbInfo?.database_type || "Connected"}</span>
          </div>
          {onNavigate && (
            <button
              onClick={() => onNavigate("db_settings")}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#398BFF]/20 hover:bg-[#398BFF]/30 border border-[#398BFF]/40 text-xs font-semibold text-[#72D9F8] hover:text-white transition-colors cursor-pointer shadow-sm"
              title="Connect another database through URL or other options"
            >
              <Link2 size={14} />
              <span>Link / Change Database</span>
            </button>
          )}
        </div>
      </div>

      {/* Relational Schema Map */}
      <div className="liquid-glass-card p-6 rounded-2xl space-y-4">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Link2 size={16} className="text-[#398BFF]" />
          Visual Relational Graph
        </h3>
        <div className="p-4 rounded-xl bg-[#071426]/70 border border-[#398BFF]/20 flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-[#153B65] text-[#72D9F8] border border-[#398BFF]/40">
            CUSTOMERS
          </div>
          <span className="text-[#8EA4C2]">──(1:N)──►</span>
          <div className="px-3 py-1.5 rounded-lg bg-[#153B65] text-[#72D9F8] border border-[#398BFF]/40">
            ORDERS
          </div>
          <span className="text-[#8EA4C2]">──(1:N)──►</span>
          <div className="px-3 py-1.5 rounded-lg bg-[#153B65] text-[#72D9F8] border border-[#398BFF]/40">
            ORDER_ITEMS
          </div>
          <span className="text-[#8EA4C2]">◄──(N:1)──</span>
          <div className="px-3 py-1.5 rounded-lg bg-[#153B65] text-[#72D9F8] border border-[#398BFF]/40">
            PRODUCTS
          </div>
          <div className="w-full flex items-center justify-center gap-8 pt-2">
            <span className="text-[#8EA4C2]">ORDERS ──(1:N)──► PAYMENTS</span>
            <span className="text-[#8EA4C2]">ORDERS ──(1:N)──► DELIVERIES</span>
          </div>
        </div>
      </div>

      {/* Tables Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {schema?.tables &&
          Object.values(schema.tables).map((t: any) => (
            <div key={t.name} className="liquid-glass-card p-5 rounded-2xl space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#398BFF]/20">
                <h4 className="font-mono font-bold text-sm text-[#72D9F8] uppercase">{t.name}</h4>
                <span className="text-[10px] text-[#8EA4C2]">{t.columns.length} columns</span>
              </div>
              <div className="space-y-1.5">
                {t.columns.map((c: any) => (
                  <div
                    key={c.name}
                    className="flex items-center justify-between text-xs py-1 px-2 rounded bg-[#071426]/40 border border-[#398BFF]/10 font-mono"
                  >
                    <span className="text-white flex items-center gap-1.5">
                      {c.primary_key && <span className="text-yellow-400 font-bold">PK</span>}
                      {c.name}
                    </span>
                    <span className="text-[#8EA4C2] text-[11px]">{c.type}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};
