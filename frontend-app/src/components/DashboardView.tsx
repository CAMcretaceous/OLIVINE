"use client";

import React, { useEffect, useState } from "react";
import {
  Users,
  ShoppingCart,
  DollarSign,
  Clock,
  Truck,
  TrendingUp,
  Package,
  Activity,
  ArrowUpRight
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";
import { DashboardSummary } from "@/types";
import { fetchDashboardSummary } from "@/services/api";

export const DashboardView: React.FC = () => {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardSummary()
      .then((res) => setData(res))
      .catch((err) => console.error("Error loading dashboard summary:", err))
      .finally(() => setLoading(false));
  }, []);

  const kpis = [
    {
      label: "Total Customers",
      value: data?.total_customers ?? 0,
      icon: Users,
      color: "#398BFF"
    },
    {
      label: "Total Orders",
      value: data?.total_orders ?? 0,
      icon: ShoppingCart,
      color: "#72D9F8"
    },
    {
      label: "Total Revenue",
      value: `₹${(data?.total_revenue ?? 0).toLocaleString()}`,
      icon: DollarSign,
      color: "#10B981"
    },
    {
      label: "Pending Payments",
      value: `₹${(data?.pending_payments ?? 0).toLocaleString()}`,
      icon: Clock,
      color: "#F59E0B"
    },
    {
      label: "Pending Deliveries",
      value: data?.pending_deliveries ?? 0,
      icon: Truck,
      color: "#EC4899"
    }
  ];

  const chartData = [
    { day: "Mon", revenue: (data?.total_revenue ?? 0) * 0.15 },
    { day: "Tue", revenue: (data?.total_revenue ?? 0) * 0.25 },
    { day: "Wed", revenue: (data?.total_revenue ?? 0) * 0.40 },
    { day: "Thu", revenue: (data?.total_revenue ?? 0) * 0.65 },
    { day: "Fri", revenue: data?.total_revenue ?? 0 }
  ];

  return (
    <div className="p-8 space-y-8 overflow-y-auto max-h-[calc(100vh-4rem)]">
      {/* Top Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-wide">Business Overview</h2>
          <p className="text-xs text-[#8EA4C2] mt-1">Live metrics from MySQL database</p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="liquid-glass-card p-4 rounded-2xl relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-[#8EA4C2]">{kpi.label}</span>
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center"
                  style={{ backgroundColor: `${kpi.color}20`, color: kpi.color }}
                >
                  <Icon size={16} />
                </div>
              </div>
              <p className="text-2xl font-bold text-white tracking-tight">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Main Content: Chart & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Area Chart */}
        <div className="lg:col-span-2 liquid-glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-white">Revenue Performance</h3>
              <p className="text-xs text-[#8EA4C2]">Weekly order transaction progression</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#398BFF" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#398BFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="day" stroke="#8EA4C2" fontSize={11} tickLine={false} />
                <YAxis stroke="#8EA4C2" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "rgba(11, 31, 58, 0.9)",
                    border: "1px solid rgba(57, 139, 255, 0.3)",
                    borderRadius: "12px",
                    color: "#fff"
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#398BFF"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Orders List */}
        <div className="liquid-glass-card p-6 rounded-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Recent Orders</h3>
            <span className="text-xs text-[#72D9F8] font-medium">Live</span>
          </div>
          <div className="space-y-3">
            {data?.recent_orders && data.recent_orders.length > 0 ? (
              data.recent_orders.map((o) => (
                <div
                  key={o.order_id}
                  className="p-3 rounded-xl bg-[#071426]/50 border border-[#398BFF]/15 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">Order #{o.order_id}</p>
                    <p className="text-[10px] text-[#8EA4C2]">{o.customer_name || `Cust #${o.customer_id}`}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#72D9F8]">₹{o.total_amount?.toLocaleString()}</p>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded ${
                        o.status === "COMPLETED" || o.status === "PAID"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {o.status}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#8EA4C2] py-6 text-center">No orders recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Activity Logs Stream */}
      <div className="liquid-glass-card p-6 rounded-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-[#398BFF]" />
            <h3 className="text-sm font-semibold text-white">Recent Audit Operations</h3>
          </div>
        </div>
        <div className="divide-y divide-[#398BFF]/15">
          {data?.recent_activities && data.recent_activities.length > 0 ? (
            data.recent_activities.map((act) => (
              <div key={act.log_id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#398BFF]/20 text-[#72D9F8] mr-2">
                    {act.operation_type}
                  </span>
                  <span className="text-white">{act.description}</span>
                </div>
                <span className="text-[10px] text-[#8EA4C2]">{act.created_at?.slice(0, 16)}</span>
              </div>
            ))
          ) : (
            <p className="text-xs text-[#8EA4C2] py-4 text-center">No activity logged yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
