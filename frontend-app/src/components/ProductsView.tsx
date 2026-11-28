"use client";

import React, { useEffect, useState } from "react";
import { Package, Search, Plus, AlertTriangle, X } from "lucide-react";
import { Product } from "@/types";
import { fetchProducts, createProduct } from "@/services/api";
import { RainbowButton } from "@/components/ui/rainbow-button";

export const ProductsView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ name: "", description: "", unit_price: 1000, stock_quantity: 50 });

  const loadData = () => {
    setLoading(true);
    fetchProducts(search)
      .then((data) => setProducts(data))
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
      await createProduct(formData);
      setFormData({ name: "", description: "", unit_price: 1000, stock_quantity: 50 });
      setShowModal(false);
      loadData();
    } catch (err) {
      alert("Error creating product");
    }
  };

  return (
    <div className="p-8 space-y-6 overflow-y-auto max-h-[calc(100vh-4rem)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-wide">Products & Inventory</h2>
          <p className="text-xs text-[#8EA4C2]">Real-time catalog pricing and warehouse stock</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search size={15} className="absolute left-3 top-2.5 text-[#8EA4C2]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl liquid-glass-input"
            />
          </div>

          <RainbowButton
            onClick={() => setShowModal(true)}
            className="h-9 px-4 text-xs font-semibold gap-1.5"
          >
            <Plus size={15} />
            <span>New Product</span>
          </RainbowButton>
        </div>
      </div>

      {/* Table */}
      <div className="liquid-glass-card rounded-2xl overflow-hidden border border-[#398BFF]/20">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0B1F3A]/80 border-b border-[#398BFF]/20 text-[#8EA4C2] uppercase font-semibold">
            <tr>
              <th className="py-3 px-4">ID</th>
              <th className="py-3 px-4">Product Name</th>
              <th className="py-3 px-4">Unit Price</th>
              <th className="py-3 px-4">Stock Quantity</th>
              <th className="py-3 px-4">Inventory Status</th>
              <th className="py-3 px-4">Created Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#398BFF]/15 text-[#EAF3FF]">
            {products.map((p) => {
              const isLow = p.stock_quantity < 5;
              return (
                <tr key={p.product_id} className="hover:bg-white/5 transition-colors">
                  <td className="py-3 px-4 font-mono text-[#72D9F8]">#{p.product_id}</td>
                  <td className="py-3 px-4 font-semibold text-white">{p.name}</td>
                  <td className="py-3 px-4 font-mono font-bold text-white">
                    ₹{p.unit_price?.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono">{p.stock_quantity} units</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        isLow
                          ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      }`}
                    >
                      {isLow ? "Low Stock" : "In Stock"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#8EA4C2]">{p.created_at?.slice(0, 10)}</td>
                </tr>
              );
            })}
            {products.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#8EA4C2]">
                  No products in database. Add fixtures or new products.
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
              <h3 className="text-sm font-semibold text-white">Add New Product</h3>
              <button onClick={() => setShowModal(false)} className="text-[#8EA4C2] hover:text-white">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#8EA4C2] mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Table Lamp"
                  className="w-full p-2 rounded-xl liquid-glass-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#8EA4C2] mb-1">Unit Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.unit_price}
                    onChange={(e) => setFormData({ ...formData, unit_price: parseFloat(e.target.value) })}
                    className="w-full p-2 rounded-xl liquid-glass-input"
                  />
                </div>
                <div>
                  <label className="block text-[#8EA4C2] mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.stock_quantity}
                    onChange={(e) => setFormData({ ...formData, stock_quantity: parseInt(e.target.value) })}
                    className="w-full p-2 rounded-xl liquid-glass-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#8EA4C2] mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
                  Save Product
                </RainbowButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
