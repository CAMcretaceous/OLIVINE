"use client";

import React, { useEffect, useState } from "react";
import { Database, Link2, LoaderCircle, PlugZap, ShieldCheck, Unplug } from "lucide-react";
import { fetchHealth, linkDatabase, unlinkDatabase } from "@/services/api";
import { DatabaseConnectionInfo } from "@/types";
import { RainbowButton } from "@/components/ui/rainbow-button";

export const DatabaseConnectionView: React.FC = () => {
  const [info, setInfo] = useState<DatabaseConnectionInfo | null>(null);
  const [url, setUrl] = useState("");
  const [initialize, setInitialize] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const refresh = () => fetchHealth().then((result) => setInfo(result.database)).catch(() => setInfo(null));
  useEffect(() => { refresh(); }, []);

  const connect = async (event: React.FormEvent) => {
    event.preventDefault();
    setWorking(true); setError(null); setStatus(null);
    try {
      const result = await linkDatabase(url, initialize);
      setInfo(result.database);
      setStatus(result.detail);
      setUrl("");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to link database"); }
    finally { setWorking(false); }
  };

  const disconnect = async () => {
    setWorking(true); setError(null); setStatus(null);
    try { setStatus((await unlinkDatabase()).detail); await refresh(); }
    catch (err) { setError(err instanceof Error ? err.message : "Unable to unlink database"); }
    finally { setWorking(false); }
  };

  return (
    <div className="h-[calc(100vh-4rem)] overflow-y-auto p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#72D9F8]">Database linking</p>
          <h2 className="mt-2 text-2xl font-bold text-white">Connect your business database</h2>
          <p className="mt-2 text-sm text-[#8EA4C2]">Link one SQLAlchemy-compatible database at a time. Credentials are used only to test and activate this runtime connection; they are not saved by OLIVINE.</p>
        </div>

        <section className="liquid-glass-card rounded-2xl p-5 md:p-6">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${info?.connected ? "bg-emerald-400/15 text-emerald-300" : "bg-[#398BFF]/15 text-[#72D9F8]"}`}><Database size={19} /></div>
            <div><h3 className="font-semibold text-white">{info?.connected ? "Active connection" : "No active connection"}</h3><p className="text-xs text-[#8EA4C2]">{info?.connected ? `${info.database_type} · ${info.configured_database}` : "Link a database to enable business records and the AI assistant."}</p></div>
          </div>
          {info?.connected && <button onClick={disconnect} disabled={working} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-red-400/30 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-400/10 disabled:opacity-50"><Unplug size={14} /> Unlink database</button>}
        </section>

        <form onSubmit={connect} className="liquid-glass-card rounded-2xl p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-2"><Link2 className="text-[#72D9F8]" size={18} /><h3 className="font-semibold text-white">Link a database</h3></div>
          <label className="block text-sm font-medium text-[#EAF3FF]">SQLAlchemy connection URL
            <input value={url} onChange={(event) => setUrl(event.target.value)} required type="password" autoComplete="off" placeholder="mysql+pymysql://user:password@host:3306/database" className="mt-2 w-full rounded-xl liquid-glass-input px-3 py-3 font-mono text-xs" />
          </label>
          <p className="text-xs leading-5 text-[#8EA4C2]">Examples: MySQL `mysql+pymysql://…`, PostgreSQL `postgresql+psycopg://…`, or SQLite `sqlite:///C:/path/to/database.db`. The required driver must be installed on the backend.</p>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#398BFF]/15 bg-[#071426]/40 p-3 text-xs text-[#8EA4C2]">
            <input checked={initialize} onChange={(event) => setInitialize(event.target.checked)} type="checkbox" className="mt-0.5" />
            <span><strong className="text-white">Initialize OLIVINE tables if needed</strong><br />Creates OLIVINE’s customers, products, orders, payments, deliveries, and activity tables when they are missing.</span>
          </label>
          {error && <p className="rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-xs text-red-100">{error}</p>}
          {status && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs text-emerald-100">{status}</p>}
          <RainbowButton disabled={working || !url.trim()} type="submit" className="h-10 px-4 text-xs font-bold gap-2"><PlugZap size={15} />{working ? <><LoaderCircle className="animate-spin" size={15} /> Connecting…</> : "Test & link database"}</RainbowButton>
        </form>

        <div className="flex gap-2 rounded-xl border border-[#398BFF]/15 bg-[#071426]/40 p-4 text-xs text-[#8EA4C2]"><ShieldCheck className="flex-shrink-0 text-[#72D9F8]" size={16} /><p>Use a database dedicated to OLIVINE or enable schema initialization. Linking another database does not delete the previously linked database or its data.</p></div>
      </div>
    </div>
  );
};
