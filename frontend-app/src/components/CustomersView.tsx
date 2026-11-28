"use client";

import React, { useEffect, useState } from "react";
import { Users, Search, Plus, Phone, Mail, MapPin, X } from "lucide-react";
import { Customer } from "@/types";
import { fetchCustomers, createCustomer } from "@/services/api";
import { RainbowButton } from "@/components/ui/rainbow-button";

export const CustomersView: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: "", phone: "", email: "", address: "" });

  const loadData = () => {
    setLoading(true);
    fetchCustomers(search)
      .then((data) => setCustomers(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    try {
      await createCustomer(formData);
      setFormData({ name: "", phone: "", email: "", address: "" });
      setShowModal(false);
      loadData();
    } catch (err) {
      alert("Error creating customer");
    }
  };

  return (
    <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-wide">Customers</h2>
          <p className="text-xs text-[#8EA4C2]">Manage registered clients and contact records</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search size={15} className="absolute left-3 top-2.5 text-[#8EA4C2]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl liquid-glass-input"
            />
          </div>

          <RainbowButton
            onClick={() => setShowModal(true)}
            className="h-9 px-4 text-xs font-semibold gap-1.5"
          >
            <Plus size={15} />
            <span>New Customer</span>
          </RainbowButton>
        </div>
      </div>

      {/* Table */}
      <div className="liquid-glass-card rounded-2xl overflow-hidden border border-[#398BFF]/20">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0B1F3A]/80 border-b border-[#398BFF]/20 text-[#8EA4C2] uppercase font-semibold">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Phone</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Address</th>
              <th className="py-3 px-4">Created Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#398BFF]/15 text-[#EAF3FF]">
            {customers.map((c) => (
              <tr key={c.customer_id} className="hover:bg-white/5 transition-colors">
                <td className="py-3 px-4 font-mono text-[#72D9F8]">#{c.customer_id}</td>
                <td className="py-3 px-4 font-semibold text-white">{c.name}</td>
                <td className="py-3 px-4 text-[#8EA4C2]">{c.phone || "—"}</td>
                <td className="py-3 px-4 text-[#8EA4C2]">{c.email || "—"}</td>
                <td className="py-3 px-4 text-[#8EA4C2] truncate max-w-xs">{c.address || "—"}</td>
                <td className="py-3 px-4 text-[#8EA4C2]">{c.created_at?.slice(0, 10)}</td>
              </tr>
            ))}
            {customers.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#8EA4C2]">
                  No customers found. Click "New Customer" or ask the AI Assistant.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="liquid-glass border border-[#398BFF]/40 rounded-2xl p-6 w-full max-w-md space-y-4 glow-blue">
            <div className="flex items-center justify-between pb-2 border-b border-[#398BFF]/20">
              <h3 className="text-sm font-semibold text-white">Create New Customer</h3>
              <button onClick={() => setShowModal(false)} className="text-[#8EA4C2] hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#8EA4C2] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Sharma ji"
                  className="w-full p-2 rounded-xl liquid-glass-input"
                />
              </div>
              <div>
                <label className="block text-[#8EA4C2] mb-1">Phone</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full p-2 rounded-xl liquid-glass-input"
                />
              </div>
              <div>
                <label className="block text-[#8EA4C2] mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="sharma@example.com"
                  className="w-full p-2 rounded-xl liquid-glass-input"
                />
              </div>
              <div>
                <label className="block text-[#8EA4C2] mb-1">Delivery Address</label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street, City, Postal Code"
                  className="w-full p-2 rounded-xl liquid-glass-input resize-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-[#8EA4C2] hover:text-white hover:bg-white/5"
                >
                  Cancel
                </button>
                <RainbowButton
                  type="submit"
                  className="h-9 px-4 text-xs font-semibold"
                >
                  Save Record
                </RainbowButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
