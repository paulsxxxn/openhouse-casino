"use client";

import { motion } from "framer-motion";
import { useAccount, useBalance } from "wagmi";
import { useCoinFlip } from "@/hooks/useCoinFlip";
import { Card } from "@/components/ui/Card";
import { cn, formatETH } from "@/lib/utils";
import type { BetRecord } from "@/types";

// ── Skeleton ──────────────────────────────────────────────────────────────────

function SkeletonCard({ delay = 0 }: { delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay }}>
      <Card className="p-5 overflow-hidden relative">
        <div className="h-2.5 w-16 rounded bg-white/5 mb-3 skeleton" />
        <div className="h-7   w-24 rounded bg-white/8 mb-2 skeleton" />
        <div className="h-2   w-12 rounded bg-white/5 skeleton" />
      </Card>
    </motion.div>
  );
}

// ── Stat card ─────────────────────────────────────────────────────────────────

function StatCard({
  label, value, sub, color = "default", delay = 0,
}: {
  label:  string;
  value:  string;
  sub?:   string;
  color?: "default" | "gold" | "green" | "red" | "purple";
  delay?: number;
}) {
  const colors = {
    default: "text-white",
    gold:    "text-casino-gold",
    green:   "text-emerald-400",
    red:     "text-red-400",
    purple:  "text-casino-purple",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      <Card className="p-5 hover:border-casino-border/80 transition-colors">
        <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">{label}</p>
        <p className={cn("text-2xl font-bold tabular-nums", colors[color])}>{value}</p>
        {sub && <p className="text-xs text-slate-600 mt-1">{sub}</p>}
      </Card>
    </motion.div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export function Dashboard() {
  const { address, isConnected } = useAccount();
  const { playerBalance, betHistory, contractInfo } = useCoinFlip();

  const { data: walletBalance, isLoading: walletLoading } =
    useBalance({ address, query: { enabled: !!address } });

  if (!isConnected) return null;

  const isLoading = walletLoading || contractInfo === undefined;

  const history = betHistory as BetRecord[];
  const wins   = history.filter((b) => b.won).length;
  const losses = history.length - wins;
  const netPnl = history.reduce(
    (acc, b) => acc + (b.won ? b.payout - b.amount : -b.amount),
    0n,
  );
  const winRate = history.length > 0 ? Math.round((wins / history.length) * 100) : 0;

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-base font-semibold text-slate-400 uppercase tracking-wider mb-5">
          Dashboard
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {isLoading ? (
            // Show 6 shimmer skeletons while data loads
            Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} delay={i * 0.04} />
            ))
          ) : (
            <>
              <StatCard
                label="Wallet ETH"
                value={walletBalance
                  ? `${parseFloat(walletBalance.formatted).toFixed(4)}`
                  : "—"}
                sub="ETH · Sepolia"
                color="gold"
                delay={0}
              />
              <StatCard
                label="Casino Balance"
                value={`${formatETH(playerBalance)}`}
                sub="ETH deposited"
                color="purple"
                delay={0.05}
              />
              <StatCard
                label="Total Bets"
                value={String(history.length)}
                sub={history.length === 1 ? "flip" : "flips"}
                delay={0.1}
              />
              <StatCard
                label="Win Rate"
                value={history.length > 0 ? `${winRate}%` : "—"}
                sub={history.length > 0 ? `${wins}W · ${losses}L` : "no bets yet"}
                color={history.length === 0 ? "default" : winRate >= 50 ? "green" : "red"}
                delay={0.15}
              />
              <StatCard
                label="Net P&L"
                value={history.length > 0
                  ? `${netPnl >= 0n ? "+" : ""}${formatETH(netPnl)}`
                  : "—"}
                sub={history.length > 0 ? "ETH all-time" : undefined}
                color={history.length === 0 ? "default" : netPnl >= 0n ? "green" : "red"}
                delay={0.2}
              />
              <StatCard
                label="House Funds"
                value={contractInfo ? `${formatETH(contractInfo.houseBalance)}` : "—"}
                sub="ETH bankroll"
                delay={0.25}
              />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
