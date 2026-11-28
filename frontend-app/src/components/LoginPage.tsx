"use client";

import React, { useState } from "react";
import { Lock, Mail, Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { loginUser } from "@/services/api";
import { RainbowButton } from "@/components/ui/rainbow-button";
import LiquidText from "@/components/ui/liquid-text";

interface LoginPageProps {
  onLoginSuccess: (user: any) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await loginUser(email, password);
      // Save session
      if (typeof window !== "undefined") {
        localStorage.setItem("olivine_token", res.access_token);
        localStorage.setItem("olivine_user", JSON.stringify(res.user));
      }
      onLoginSuccess(res.user);
    } catch (err: any) {
      setError(err.message || "Invalid credentials. Please verify your email and password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center p-4 relative z-10 overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#398BFF]/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#72D9F8]/10 rounded-full blur-3xl pointer-events-none" />

      {/* 3D Liquid Glass Login Card */}
      <div className="w-full max-w-md liquid-glass p-8 rounded-3xl border border-[#398BFF]/30 glow-blue relative z-10 space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-1">
          {/* Liquid text OLIVINE title */}
          <div className="relative w-full" aria-label="OLIVINE">
            <LiquidText
              text="OLIVINE"
              tone="dark"
              color="#EAF3FF"
              highlight="#72D9F8"
              accentColor="#398BFF"
              fontSize={72}
              fontWeight={800}
              viscosity={0.6}
              trailLength={8}
              autoplay={true}
              className="w-full"
            />
          </div>
          <div className="flex items-center justify-center gap-2 -mt-1">
            <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-[#398BFF]/20 text-[#72D9F8] border border-[#72D9F8]/30">
              AI OS
            </span>
          </div>
          <p className="text-xs text-[#8EA4C2]">
            Your business. Your language. Your AI.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-200 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[#8EA4C2] mb-1.5 font-medium">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-3 text-[#8EA4C2]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yourbusiness.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl liquid-glass-input text-sm text-white placeholder-[#8EA4C2]/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-[#8EA4C2] mb-1.5 font-medium">Password</label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-3 text-[#8EA4C2]" />
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl liquid-glass-input text-sm text-white placeholder-[#8EA4C2]/50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-3 text-[#8EA4C2] hover:text-white"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <RainbowButton
            type="submit"
            disabled={loading}
            className="w-full h-11 text-xs font-bold gap-2"
          >
            <span>{loading ? "Authenticating Session..." : "Enter OLIVINE Operating System"}</span>
            <ArrowRight size={15} />
          </RainbowButton>
        </form>

        <div className="pt-2 text-center text-[11px] text-[#8EA4C2]/70 flex items-center justify-center gap-1.5">
          <ShieldCheck size={14} className="text-[#72D9F8]" />
          <span>Role-Based Access Control & Strict Verification Mode</span>
        </div>
      </div>
    </div>
  );
};
