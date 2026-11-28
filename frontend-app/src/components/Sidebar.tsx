"use client";

import React from "react";
import {
  Sparkles,
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  CreditCard,
  Truck,
  Database,
  BarChart3,
  History,
  Building2,
  HardDrive,
  Shield,
  Settings,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Home
} from "lucide-react";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen
}) => {
  const isCompact = !mobileOpen && collapsed;
  const selectTab = (tab: string) => {
    setCurrentTab(tab);
    setMobileOpen(false);
  };
  const navSections = [
    {
      title: "INTELLIGENCE",
      items: [
        { id: "assistant", label: "AI Assistant", icon: Sparkles, primary: true },
        { id: "help", label: "Tips & Help", icon: CircleHelp },
        { id: "warp_carousel", label: "Home", icon: Home }
      ]
    },
    {
      title: "BUSINESS MANAGEMENT",
      items: [
        { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
        { id: "customers", label: "Customers", icon: Users },
        { id: "products", label: "Products & Inventory", icon: Package },
        { id: "orders", label: "Orders", icon: ShoppingCart },
        { id: "payments", label: "Payments", icon: CreditCard },
        { id: "deliveries", label: "Deliveries", icon: Truck }
      ]
    },
    {
      title: "DATA & INSIGHTS",
      items: [
        { id: "database", label: "Database Explorer", icon: Database },
        { id: "history", label: "Activity History", icon: History }
      ]
    },
    {
      title: "CONFIGURATION",
      items: [
        { id: "db_settings", label: "Database Connection", icon: HardDrive },
        { id: "settings", label: "Settings", icon: Settings }
      ]
    }
  ];

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-40 transition-all duration-300 ease-in-out liquid-glass border-r border-[#398BFF]/20 ${
        mobileOpen ? "flex w-72" : "hidden"
      } xl:flex ${isCompact ? "xl:w-20" : "xl:w-64"} flex-col justify-between`}
    >
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center justify-between px-4 border-b border-[#398BFF]/15">
          {!isCompact ? (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#398BFF] to-[#72D9F8] flex items-center justify-center font-bold text-white shadow-lg shadow-[#398BFF]/30">
                O
              </div>
              <div>
                <h1 className="font-bold text-lg tracking-wider text-white flex items-center gap-1.5">
                  OLIVINE
                  <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-[#398BFF]/20 text-[#72D9F8] border border-[#72D9F8]/30">
                    AI OS
                  </span>
                </h1>
                <p className="text-[10px] text-[#8EA4C2] truncate max-w-[140px]">
                  Your business. Your AI.
                </p>
              </div>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#398BFF] to-[#72D9F8] flex items-center justify-center font-bold text-white shadow-lg shadow-[#398BFF]/30">
                O
              </div>
            </div>
          )}

          <button
            onClick={() => mobileOpen ? setMobileOpen(false) : setCollapsed(!collapsed)}
            className="text-[#8EA4C2] hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
            title={mobileOpen ? "Close menu" : isCompact ? "Expand sidebar" : "Collapse sidebar"}
          >
            {mobileOpen ? <ChevronLeft size={18} /> : isCompact ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="py-4 px-3 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
          {navSections.map((sec, idx) => (
            <div key={idx} className="space-y-1">
              {!isCompact && (
                <h2 className="text-[10px] font-semibold tracking-wider text-[#8EA4C2]/70 uppercase px-3 mb-2">
                  {sec.title}
                </h2>
              )}
              {sec.items.map((item) => {
                const Icon = item.icon;
                const active = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group relative ${
                      active
                        ? "liquid-glass-active text-white font-semibold"
                        : "text-[#8EA4C2] hover:text-white hover:bg-white/5"
                    }`}
                    title={isCompact ? item.label : undefined}
                  >
                    <Icon
                      size={18}
                      className={`transition-colors ${
                        active
                          ? "text-[#72D9F8]"
                          : "primary" in item && item.primary
                          ? "text-[#398BFF] group-hover:text-[#72D9F8]"
                          : "text-[#8EA4C2] group-hover:text-white"
                      }`}
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                    {active && (
                      <span className="absolute right-2 w-1.5 h-4 rounded-full bg-[#72D9F8] shadow-sm shadow-[#72D9F8]" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-[#398BFF]/15">
        <div className="flex items-center gap-3 p-2 rounded-xl bg-[#0B1F3A]/60 border border-[#398BFF]/20">
          <div className="w-8 h-8 rounded-full bg-[#153B65] border border-[#398BFF]/40 flex items-center justify-center text-xs font-semibold text-[#72D9F8]">
            AD
          </div>
          {!isCompact && (
            <div className="overflow-hidden">
              <p className="text-xs font-medium text-white truncate">Administrator</p>
              <p className="text-[10px] text-[#8EA4C2] truncate">admin@olivine.internal</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
