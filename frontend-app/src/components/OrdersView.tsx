"use client";

import React, { useEffect, useState } from "react";
import { ShoppingCart, Eye, Clock, CheckCircle2 } from "lucide-react";
import { Order } from "@/types";
import { fetchOrders } from "@/services/api";

export const OrdersView: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders()
      .then((data) => setOrders(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-wide">Orders</h2>
        <p className="text-xs text-[#8EA4C2]">Coordinated retail order records, line items, and balances</p>
      </div>

      <div className="liquid-glass-card rounded-2xl overflow-hidden border border-[#398BFF]/20">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0B1F3A]/80 border-b border-[#398BFF]/20 text-[#8EA4C2] uppercase font-semibold">
            <tr>
              <th className="py-3 px-4">Order ID</th>
              <th className="py-3 px-4">Customer</th>
              <th className="py-3 px-4">Items Summary</th>
              <th className="py-3 px-4">Total Amount</th>
              <th className="py-3 px-4">Paid Amount</th>
              <th className="py-3 px-4">Outstanding</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Order Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#398BFF]/15 text-[#EAF3FF]">
            {orders.map((o) => (
              <tr key={o.order_id} className="hover:bg-white/5 transition-colors">
                <td className="py-3 px-4 font-mono font-bold text-[#72D9F8]">#{o.order_id}</td>
                <td className="py-3 px-4 font-semibold text-white">
                  {o.customer_name || `Cust #${o.customer_id}`}
                </td>
                <td className="py-3 px-4 text-[#8EA4C2]">
                  {o.items?.length > 0
                    ? o.items.map((i) => `${i.quantity}x ${i.product_name}`).join(", ")
                    : "No items"}
                </td>
                <td className="py-3 px-4 font-mono font-bold text-white">
                  ₹{o.total_amount?.toLocaleString()}
                </td>
                <td className="py-3 px-4 font-mono text-[#72D9F8]">
                  ₹{o.paid_amount?.toLocaleString()}
                </td>
                <td className="py-3 px-4 font-mono text-yellow-300">
                  ₹{o.balance_amount?.toLocaleString()}
                </td>
                <td className="py-3 px-4">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                      o.status === "COMPLETED" || o.status === "PAID"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {o.status}
                  </span>
                </td>
                <td className="py-3 px-4 text-[#8EA4C2]">{o.order_date?.slice(0, 16)}</td>
              </tr>
            ))}
            {orders.length === 0 && !loading && (
              <tr>
                <td colSpan={8} className="py-8 text-center text-[#8EA4C2]">
                  No orders found. Use the AI Assistant to create new orders effortlessly.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
