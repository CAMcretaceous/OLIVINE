"use client";

import React from "react";
import { Search, Bell, Database, CheckCircle2, AlertTriangle, ShieldCheck } from "lucide-react";
import { DatabaseConnectionInfo } from "@/types";

interface HeaderProps {
  title: string;
  dbInfo: DatabaseConnectionInfo | null;
  onOpenQuickCreate?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title, dbInfo, onOpenQuickCreate }) => {
  return (
    <header className="h-16 liquid-glass border-b border-[#398BFF]/15 px-3 md:px-6 flex items-center justify-between sticky top-0 z-30 gap-2">
      <div className="flex min-w-0 items-center gap-3">
        <h2 className="truncate text-base md:text-lg font-semibold text-white tracking-wide">{title}</h2>
        <span className="text-xs text-[#8EA4C2] hidden md:inline">| Retail Order Management</span>
      </div>

      <div className="flex flex-shrink-0 items-center gap-2 md:gap-4">
        {/* Global Search */}
        <div className="relative hidden md:block w-64">
          <Search size={16} className="absolute left-3 top-2.5 text-[#8EA4C2]" />
          <input
            type="text"
            placeholder="Search records, orders..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl liquid-glass-input placeholder-[#8EA4C2]/60"
          />
        </div>

        {/* Database Status Pill */}
        <div
          className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${
            dbInfo?.connected
              ? "bg-[#398BFF]/10 text-[#72D9F8] border-[#398BFF]/30"
              : "bg-red-500/10 text-red-300 border-red-500/30"
          }`}
          title={
            dbInfo
              ? `DB: ${dbInfo.configured_database} (${dbInfo.database_type}) - ${dbInfo.active_version}`
              : "Connecting to database..."
          }
        >
          <Database size={13} className={dbInfo?.connected ? "text-[#72D9F8]" : "text-red-400"} />
          <span className="hidden sm:inline">
            {dbInfo?.connected ? dbInfo.database_type : "Disconnected"}
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              dbInfo?.connected ? "bg-[#72D9F8] animate-pulse shadow-sm shadow-[#72D9F8]" : "bg-red-500"
            }`}
          />
        </div>

        {/* Notifications */}
        <button
          className="p-2 text-[#8EA4C2] hover:text-white rounded-xl hover:bg-white/5 transition-colors relative"
          title="Notifications"
        >
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#398BFF]" />
        </button>
      </div>
    </header>
  );
};
