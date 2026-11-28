"use client";

import React, { useState } from "react";
import { RainbowButton } from "@/components/ui/rainbow-button";
import {
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Package,
  Calendar,
  CreditCard,
  User,
  RotateCcw,
  Paperclip,
  Mic,
  ChevronRight
} from "lucide-react";
import { AgentPlan, AgentExecuteResponse } from "@/types";
import { sendAgentMessage, executeAgentPlan } from "@/services/api";

interface Message {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  plan?: AgentPlan | null;
  execution?: AgentExecuteResponse | null;
}

export const AssistantWorkspace: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-1",
      sender: "assistant",
      text: "Good morning. What would you like to get done? Describe your business activity in plain language. I'll organize it for you.",
      timestamp: "09:00 AM"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [activePlan, setActivePlan] = useState<AgentPlan | null>(null);
  const plannedCustomer = activePlan?.steps.find((step) => step.action === "create_customer")?.parameters;

  const handleSend = async (textToSend?: string) => {
    const query = textToSend || input;
    if (!query.trim() || loading) return;

    const userMsg: Message = {
      id: `usr-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await sendAgentMessage(query);
      const assistantMsg: Message = {
        id: `asst-${Date.now()}`,
        sender: "assistant",
        text: res.assistant_reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        plan: res.plan
      };

      setMessages((prev) => [...prev, assistantMsg]);
      if (res.plan) {
        setActivePlan(res.plan);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "assistant",
          text: `Error processing request: ${err.message || "Failed to reach AI agent."}. Please verify backend server is online.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveExecute = async () => {
    if (!activePlan || executing) return;
    setExecuting(true);

    try {
      const res: AgentExecuteResponse = await executeAgentPlan(activePlan.plan_id, true);
      const confirmationMsg: Message = {
        id: `exec-${Date.now()}`,
        sender: "assistant",
        text: res.message,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        execution: res
      };
      setMessages((prev) => [...prev, confirmationMsg]);
      setActivePlan(null);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `exec-err-${Date.now()}`,
          sender: "assistant",
          text: `Execution failed: ${err.message || "Unknown error"}. Transaction rolled back safely.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    } finally {
      setExecuting(false);
    }
  };

  const handleCancelPlan = () => {
    setActivePlan(null);
  };

  return (
    <div className="flex w-full h-[calc(100vh-4rem)] overflow-hidden">
      {/* Center: Main Conversational Workspace */}
      <div className="flex-1 min-w-0 flex flex-col justify-between overflow-hidden relative">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-3 md:p-6 space-y-4 md:space-y-6">
          {messages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                className={`flex w-full min-w-0 gap-3 max-w-3xl ${isUser ? "ml-auto justify-end" : "mr-auto"}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#398BFF] to-[#72D9F8] flex-shrink-0 flex items-center justify-center text-white shadow-md shadow-[#398BFF]/30">
                    <Sparkles size={16} />
                  </div>
                )}

                <div
                  className={`min-w-0 max-w-[calc(100%-2.75rem)] break-words p-4 rounded-2xl text-sm leading-relaxed backdrop-blur-md shadow-lg ${
                    isUser
                      ? "bg-[#398BFF]/20 border border-[#398BFF]/40 text-[#EAF3FF] rounded-tr-none"
                      : "liquid-glass-card text-[#EAF3FF] rounded-tl-none border-[#72D9F8]/20"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {/* Inline Action Button in Message bubble to open or inspect task preview */}
                  {msg.plan && (
                    <div className="mt-3 pt-3 border-t border-[#398BFF]/20 flex items-center justify-between gap-3">
                      <div className="text-xs text-[#72D9F8] flex items-center gap-1.5 font-medium">
                        <Package size={14} />
                        <span>Plan Ready: {msg.plan.summary}</span>
                      </div>
                      <RainbowButton
                        onClick={() => setActivePlan(msg.plan || null)}
                        className="h-8 px-3 text-xs font-semibold gap-1"
                      >
                        <span>View Task Preview</span>
                        <ChevronRight size={13} />
                      </RainbowButton>
                    </div>
                  )}

                  {/* If assistant response included an execution result with verified checks */}
                  {msg.execution?.verification?.verified && (
                    <div className="mt-3 pt-3 border-t border-[#72D9F8]/20 flex items-center gap-2 text-xs text-[#72D9F8] font-medium">
                      <ShieldCheck size={15} />
                      <span>Coordinated transaction committed & verified in database.</span>
                    </div>
                  )}

                  <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-[#8EA4C2]/60">
                    <Clock size={10} />
                    <span>{msg.timestamp}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {loading && (
            <div className="flex w-full min-w-0 gap-3 max-w-xl">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#398BFF] to-[#72D9F8] flex items-center justify-center text-white shadow-md animate-pulse">
                <Sparkles size={16} />
              </div>
              <div className="min-w-0 liquid-glass-card px-4 py-3 rounded-2xl rounded-tl-none text-xs text-[#72D9F8] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#72D9F8] animate-ping" />
                <span>Reading schema & extracting business records...</span>
              </div>
            </div>
          )}
        </div>

        {/* Suggested Prompts & Composer */}
        <div className="p-3 pt-2 md:p-6 md:pt-2">
          {/* Liquid Glass Composer */}
          <div className="min-w-0 liquid-glass rounded-2xl p-2 border border-[#398BFF]/30 glow-blue">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Describe your business activity (e.g., 'Sharma ji ordered 2 lamps and a mirror, deliver Friday, paid half')..."
              rows={2}
              className="w-full bg-transparent px-3 py-2 text-sm text-[#EAF3FF] placeholder-[#8EA4C2]/60 focus:outline-none resize-none"
            />

            <div className="flex items-center justify-between px-2 pt-1 border-t border-[#398BFF]/15">
              <div className="flex items-center gap-2 text-xs text-[#8EA4C2]">
                <button
                  type="button"
                  disabled
                  className="p-1.5 rounded-lg opacity-40 cursor-not-allowed hover:bg-white/5"
                  title="Attachment control (disabled in initial version)"
                >
                  <Paperclip size={16} />
                </button>
                <button
                  type="button"
                  disabled
                  className="p-1.5 rounded-lg opacity-40 cursor-not-allowed hover:bg-white/5"
                  title="Voice input control (disabled in initial version)"
                >
                  <Mic size={16} />
                </button>
                <span className="text-[11px] hidden sm:inline text-[#8EA4C2]/70">
                  Press Enter to send, Shift+Enter for newline
                </span>
              </div>

              <RainbowButton
                onClick={() => handleSend()}
                disabled={!input.trim() || loading}
                className="h-9 px-4 text-xs font-semibold gap-2"
              >
                <span>Send</span>
                <Send size={13} />
              </RainbowButton>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Contextual Task & Execution Preview Panel */}
      {activePlan && (
        <aside className="fixed inset-x-0 bottom-0 z-40 max-h-[78vh] border-t border-[#398BFF]/25 bg-[#0B1F3A]/95 backdrop-blur-xl flex flex-col justify-between overflow-y-auto p-4 shadow-2xl xl:static xl:w-[420px] xl:max-h-none xl:flex-shrink-0 xl:border-l xl:border-t-0 xl:p-5">
          <div className="space-y-4">
            {/* Panel Title */}
            <div className="flex items-center justify-between pb-3 border-b border-[#398BFF]/20">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#72D9F8] animate-pulse" />
                <h3 className="font-semibold text-sm text-white tracking-wide">
                  Operation Plan Preview
                </h3>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-[#398BFF]/20 text-[#72D9F8] border border-[#72D9F8]/30 font-medium">
                {activePlan.intent}
              </span>
            </div>

            {/* Resolved Customer */}
            <div className="liquid-glass-card p-3 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#8EA4C2]">
                <span className="flex items-center gap-1.5 font-medium">
                  <User size={14} className="text-[#398BFF]" />
                  Customer
                </span>
                {activePlan.customer ? (
                  <span className="text-[#72D9F8] text-[11px] flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={12} /> Matched (ID: #{activePlan.customer.customer_id})
                  </span>
                ) : plannedCustomer?.name ? (
                  <span className="text-[#72D9F8] text-[11px] flex items-center gap-1 font-semibold">
                    <CheckCircle2 size={12} /> Ready to create
                  </span>
                ) : (
                  <span className="text-red-400 text-[11px] flex items-center gap-1">
                    <AlertCircle size={12} /> Missing / Unresolved
                  </span>
                )}
              </div>
              <p className="text-sm font-semibold text-white">
                {activePlan.customer ? activePlan.customer.name : plannedCustomer?.name || "Unresolved Customer"}
              </p>
              {activePlan.customer?.phone && (
                <p className="text-xs text-[#8EA4C2]">{activePlan.customer.phone}</p>
              )}
            </div>

            {/* Order Items & Calculations */}
            {activePlan.items.length > 0 && <div className="liquid-glass-card p-3 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#8EA4C2]">
                <span className="flex items-center gap-1.5 font-medium">
                  <Package size={14} className="text-[#398BFF]" />
                  Order Items
                </span>
                <span className="text-[11px] text-[#72D9F8] font-semibold">{activePlan.items.length} items</span>
              </div>

              <div className="space-y-1.5">
                {activePlan.items.map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-lg bg-[#071426]/70 border border-[#398BFF]/20"
                  >
                    <div>
                      <p className="font-semibold text-white">{it.product_name || it.requested_name}</p>
                      <p className="text-[10px] text-[#8EA4C2]">
                        Qty: {it.quantity} × ₹{it.unit_price?.toLocaleString() || "0"}
                      </p>
                    </div>
                    <span className="font-bold text-[#72D9F8]">
                      ₹{it.subtotal?.toLocaleString() || "0"}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals Breakdown */}
              <div className="pt-2 border-t border-[#398BFF]/20 space-y-1.5 text-xs">
                <div className="flex justify-between text-[#8EA4C2]">
                  <span>Total Amount:</span>
                  <span className="font-bold text-white text-sm">
                    ₹{activePlan.calculations.total_amount?.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-[#8EA4C2]">
                  <span>Initial Payment:</span>
                  <span className="font-bold text-[#72D9F8] text-sm">
                    ₹{activePlan.calculations.payment_amount?.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-[#8EA4C2]">
                  <span>Remaining Balance:</span>
                  <span className="font-bold text-yellow-300 text-sm">
                    ₹{activePlan.calculations.balance_amount?.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>}

            {activePlan.steps.length > 0 && (
              <div className="liquid-glass-card p-3 rounded-xl space-y-2">
                <p className="text-xs font-medium text-[#8EA4C2]">Planned changes</p>
                {activePlan.steps.map((step) => (
                  <p key={step.step_id} className="text-xs text-white leading-relaxed">
                    • {step.description}
                  </p>
                ))}
              </div>
            )}

            {/* Delivery Info */}
            {activePlan.delivery && (
              <div className="liquid-glass-card p-3 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#8EA4C2]">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Calendar size={14} className="text-[#398BFF]" />
                    Delivery Schedule
                  </span>
                  <span className="text-[11px] text-[#72D9F8] capitalize font-medium">{activePlan.delivery.raw_text}</span>
                </div>
                <p className="text-xs font-semibold text-white">
                  {activePlan.delivery.scheduled_date} (Asia/Kolkata)
                </p>
                {activePlan.delivery.delivery_address && (
                  <p className="text-[11px] text-[#8EA4C2] truncate">
                    Address: {activePlan.delivery.delivery_address}
                  </p>
                )}
              </div>
            )}

            {/* Validation & Risks */}
            {activePlan.risks.length > 0 && (
              <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle size={14} />
                  <span>Warnings & Checks</span>
                </div>
                {activePlan.risks.map((r, i) => (
                  <p key={i} className="text-[11px] text-yellow-300/90 leading-tight">
                    • {r}
                  </p>
                ))}
              </div>
            )}

            {/* Missing Info Prompt */}
            {activePlan.missing_information.length > 0 && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle size={14} />
                  <span>Missing Requirements</span>
                </div>
                {activePlan.missing_information.map((m, i) => (
                  <p key={i} className="text-[11px] text-red-300/90 leading-tight">
                    • {m}
                  </p>
                ))}
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-[#398BFF]/20 space-y-2">
            <RainbowButton
              onClick={handleApproveExecute}
              disabled={!activePlan.can_execute || executing}
              className="w-full h-11 text-xs font-bold gap-2"
            >
              <ShieldCheck size={16} />
              <span>{executing ? "Saving changes..." : activePlan.intent === "CREATE_CUSTOMER" ? "Approve & Create Customer" : activePlan.intent === "RECORD_PAYMENT" ? "Approve & Record Payment" : "Approve & Execute Transaction"}</span>
            </RainbowButton>

            <button
              onClick={handleCancelPlan}
              disabled={executing}
              className="w-full py-2 rounded-xl text-xs font-medium text-[#8EA4C2] hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              Dismiss Preview
            </button>
          </div>
        </aside>
      )}
    </div>
  );
};
