"use client";

import React, { useEffect, useState } from "react";
import { AssistantWorkspace } from "@/components/AssistantWorkspace";
import { DashboardView } from "@/components/DashboardView";
import { CustomersView } from "@/components/CustomersView";
import { ProductsView } from "@/components/ProductsView";
import { OrdersView } from "@/components/OrdersView";
import { DatabaseExplorerView } from "@/components/DatabaseExplorerView";
import { LoginPage } from "@/components/LoginPage";
import { HelpView } from "@/components/HelpView";
import { DatabaseConnectionView } from "@/components/DatabaseConnectionView";
import WarpCarouselDemo from "@/components/ui/warp-carousel-demo";
import { ShaderBackground } from "@/components/ui/j-shader";
import ImmersiveFullscreenNav from "@/components/ui/immersive-full-screen-nav";
import { DatabaseConnectionInfo } from "@/types";
import { fetchHealth, fetchPayments, fetchDeliveries, fetchHistory } from "@/services/api";

export default function Home() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState("warp_carousel");
  const [dbInfo, setDbInfo] = useState<DatabaseConnectionInfo | null>(null);
  const [backendUnavailable, setBackendUnavailable] = useState(false);

  // Check saved session on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedUser = localStorage.getItem("olivine_user");
      if (savedUser) {
        try {
          setCurrentUser(JSON.parse(savedUser));
        } catch {
          // Ignore parse errors
        }
      }
    }
  }, []);

  // Generic data states for other tabs
  const [payments, setPayments] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  useEffect(() => {
    fetchHealth()
      .then((res) => {
        setDbInfo(res.database);
        setBackendUnavailable(false);
      })
      .catch(() => setBackendUnavailable(true));
  }, []);

  useEffect(() => {
    if (currentTab === "payments") fetchPayments().then(setPayments).catch(console.error);
    if (currentTab === "deliveries") fetchDeliveries().then(setDeliveries).catch(console.error);
    if (currentTab === "history") fetchHistory().then(setHistory).catch(console.error);
  }, [currentTab]);

  const getTitle = () => {
    switch (currentTab) {
      case "warp_carousel":
        return "Home";
      case "assistant":
        return "AI Assistant";
      case "help":
        return "Tips & Help";
      case "dashboard":
        return "Executive Dashboard";
      case "customers":
        return "Customer Management";
      case "products":
        return "Product & Inventory Management";
      case "orders":
        return "Order Management";
      case "payments":
        return "Payment Management";
      case "deliveries":
        return "Delivery Management";
      case "database":
        return "Database Explorer";
      case "history":
        return "Activity History";
      case "db_settings":
        return "Database Connection Settings";
      case "settings":
        return "System Settings";
      default:
        return "OLIVINE";
    }
  };

  // Render login page if not authenticated
  if (!currentUser) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden">
        <ShaderBackground className="fixed inset-0 pointer-events-none z-0" />
        <div className="fixed inset-0 bg-[#071426]/70 pointer-events-none z-0" />
        <LoginPage onLoginSuccess={(user) => {
          setCurrentUser(user);
          setCurrentTab("warp_carousel");
        }} />
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden text-[#EAF3FF] flex flex-col relative">
      <ShaderBackground className="fixed inset-0 pointer-events-none z-0" />
      <div className="fixed inset-0 bg-[#071426]/70 pointer-events-none z-0" />

      <ImmersiveFullscreenNav
        navConfig={{
          brand: `OLIVINE · ${getTitle()}`,
          brandHref: "#",
          overlayBg: "#071426",
          headerClosedColor: "#EAF3FF",
          headerOpenColor: "#72D9F8",
          clipOrigin: "bottom",
          onBrandClick: () => setCurrentTab("warp_carousel"),
        }}
        navContent={{
          agencyName: "OLIVINE AI OS",
          tagline: dbInfo?.connected
            ? `${dbInfo.database_type} · Your business. Your language. Your AI.`
            : "Your business. Your language. Your AI.",
          location: "Asia/Kolkata · Strict ACID",
          links: [
            { label: "Home", href: "#home", onClick: () => setCurrentTab("warp_carousel") },
            { label: "AI Assistant", href: "#assistant", onClick: () => setCurrentTab("assistant") },
            { label: "Dashboard", href: "#dashboard", onClick: () => setCurrentTab("dashboard") },
            { label: "Customers", href: "#customers", onClick: () => setCurrentTab("customers") },
            { label: "Products", href: "#products", onClick: () => setCurrentTab("products") },
            { label: "Orders", href: "#orders", onClick: () => setCurrentTab("orders") },
            { label: "Payments", href: "#payments", onClick: () => setCurrentTab("payments") },
            { label: "Deliveries", href: "#deliveries", onClick: () => setCurrentTab("deliveries") },
            { label: "Database", href: "#database", onClick: () => setCurrentTab("database") },
            { label: "Database Connection", href: "#db_settings", onClick: () => setCurrentTab("db_settings") },
            { label: "Settings", href: "#settings", onClick: () => setCurrentTab("settings") },
          ],
          images: [
            "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
            "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
          ],
          socials: [
            { type: "twitter", href: "#" },
            { type: "linkedin", href: "#" },
          ],
        }}
      />

      {/* Main App Container */}
      <div className="relative z-10 flex-1 min-w-0 w-full flex flex-col min-h-screen pt-20">
        <main className="flex-1 min-w-0 overflow-hidden">
          {backendUnavailable && (
            <div className="mx-6 mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-xs text-amber-100">
              OLIVINE is open, but the local backend is unavailable. Start the FastAPI server on port 9200, then refresh this page.
            </div>
          )}
          {currentTab === "assistant" && <AssistantWorkspace />}
          {currentTab === "help" && <HelpView />}
          {currentTab === "dashboard" && <DashboardView />}
          {currentTab === "customers" && <CustomersView />}
          {currentTab === "products" && <ProductsView />}
          {currentTab === "orders" && <OrdersView />}
          {currentTab === "database" && <DatabaseExplorerView onNavigate={setCurrentTab} />}
          {currentTab === "db_settings" && <DatabaseConnectionView />}
          {currentTab === "warp_carousel" && (
            <div className="w-full h-[calc(100vh-5rem)] flex flex-col overflow-hidden">
              <WarpCarouselDemo onNavigate={setCurrentTab} />
            </div>
          )}

          {/* Payments View */}
          {currentTab === "payments" && (
            <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-wide">Payments</h2>
                <p className="text-xs text-[#8EA4C2]">Individual payment ledger entries and audit reconciliation</p>
              </div>
              <div className="liquid-glass-card rounded-2xl overflow-hidden border border-[#398BFF]/20">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B1F3A]/80 border-b border-[#398BFF]/20 text-[#8EA4C2] uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Payment ID</th>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Payment Method</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Payment Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#398BFF]/15 text-[#EAF3FF]">
                    {payments.map((p) => (
                      <tr key={p.payment_id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 font-mono text-[#72D9F8]">#{p.payment_id}</td>
                        <td className="py-3 px-4 font-mono font-bold text-white">#{p.order_id}</td>
                        <td className="py-3 px-4 text-white">{p.customer_name || "—"}</td>
                        <td className="py-3 px-4 font-mono font-bold text-[#72D9F8]">₹{p.amount?.toLocaleString()}</td>
                        <td className="py-3 px-4">{p.payment_method}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            {p.payment_status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#8EA4C2]">{p.payment_date?.slice(0, 16)}</td>
                      </tr>
                    ))}
                    {payments.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#8EA4C2]">No payments recorded yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Deliveries View */}
          {currentTab === "deliveries" && (
            <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-wide">Deliveries</h2>
                <p className="text-xs text-[#8EA4C2]">Dispatch schedules resolved in Asia/Kolkata timezone</p>
              </div>
              <div className="liquid-glass-card rounded-2xl overflow-hidden border border-[#398BFF]/20">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B1F3A]/80 border-b border-[#398BFF]/20 text-[#8EA4C2] uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Delivery ID</th>
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Scheduled Date</th>
                      <th className="py-3 px-4">Delivery Address</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#398BFF]/15 text-[#EAF3FF]">
                    {deliveries.map((d) => (
                      <tr key={d.delivery_id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 font-mono text-[#72D9F8]">#{d.delivery_id}</td>
                        <td className="py-3 px-4 font-mono font-bold text-white">#{d.order_id}</td>
                        <td className="py-3 px-4 text-white">{d.customer_name || "—"}</td>
                        <td className="py-3 px-4 font-semibold text-white">{d.scheduled_date}</td>
                        <td className="py-3 px-4 text-[#8EA4C2] truncate max-w-xs">{d.delivery_address || "Standard Address"}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-blue-500/20 text-[#72D9F8] border border-[#398BFF]/30">
                            {d.delivery_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {deliveries.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#8EA4C2]">No scheduled deliveries found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Activity History View */}
          {currentTab === "history" && (
            <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-wide">Activity History & Audit Log</h2>
                <p className="text-xs text-[#8EA4C2]">Full audit trace of AI-agent and user operations</p>
              </div>
              <div className="liquid-glass-card rounded-2xl overflow-hidden border border-[#398BFF]/20">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B1F3A]/80 border-b border-[#398BFF]/20 text-[#8EA4C2] uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Log ID</th>
                      <th className="py-3 px-4">Operation Type</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#398BFF]/15 text-[#EAF3FF]">
                    {history.map((h) => (
                      <tr key={h.log_id} className="hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 font-mono text-[#72D9F8]">#{h.log_id}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#72D9F8]">{h.operation_type}</td>
                        <td className="py-3 px-4 text-white">{h.description}</td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            {h.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#8EA4C2]">{h.created_at?.slice(0, 19).replace("T", " ")}</td>
                      </tr>
                    ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[#8EA4C2]">No history logged.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}


          {/* Settings */}
          {currentTab === "settings" && (
            <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-wide">System Settings</h2>
                <p className="text-xs text-[#8EA4C2]">Operating system configuration and runtime parameters</p>
              </div>
              <div className="liquid-glass-card p-6 rounded-2xl max-w-xl space-y-3 text-xs">
                <div className="flex justify-between py-2 border-b border-[#398BFF]/15">
                  <span className="text-[#8EA4C2]">Platform Name</span>
                  <span className="font-semibold text-white">OLIVINE</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#398BFF]/15">
                  <span className="text-[#8EA4C2]">Visual Theme</span>
                  <span className="font-semibold text-[#72D9F8]">3D Liquid Glass (Dark Navy)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#398BFF]/15">
                  <span className="text-[#8EA4C2]">Business Timezone</span>
                  <span className="font-semibold text-white">Asia/Kolkata</span>
                </div>
                <div className="flex justify-between py-2 border-b border-[#398BFF]/15">
                  <span className="text-[#8EA4C2]">Security Mode</span>
                  <span className="font-semibold text-emerald-400">Strict ACID Transactions & Human-in-the-Loop Approval</span>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
