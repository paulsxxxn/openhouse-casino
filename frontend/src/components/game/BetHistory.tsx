"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { parseAbiItem } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import { useCoinFlip } from "@/hooks/useCoinFlip";
import { Card } from "@/components/ui/Card";
import { cn, formatETH, formatTimestamp, sideLabel } from "@/lib/utils";
import { COIN_FLIP_ABI, CONTRACT_ADDRESS } from "@/lib/contract";
import { HouseIcon, HexChainIcon } from "./CoinIcons";
import type { BetRecord } from "@/types";

const ES = "https://sepolia.etherscan.io";
const abbrev = (h: string | null | undefined, n = 12) => (h ? `${h.slice(0, n)}…` : "—");

// Pre-parsed event signatures for typed log queries
const BET_COMMITTED_EVENT = parseAbiItem(
  "event BetCommitted(address indexed player, bytes32 commitment, uint256 amount)"
);
const BET_RESOLVED_EVENT = parseAbiItem(
  "event BetResolved(address indexed player, uint8 choice, uint8 result, bool won, uint256 amount, uint256 payout, uint256 timestamp)"
);

interface VerifyData {
  blockHash:    string | null;
  commitTxHash: string | null;
  revealTxHash: string | null;
}

// ── Verify sub-panel ──────────────────────────────────────────────────────────

function VRow({ label, value, href }: {
  label: string; value: React.ReactNode; href?: string;
}) {
  return (
    <div className="grid text-[11px] font-mono leading-[1.8]"
         style={{ gridTemplateColumns: "8rem 1fr" }}>
      <span className="text-emerald-800 pr-2 shrink-0">{label}</span>
      <span className="text-emerald-300 break-all min-w-0">
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer"
             className="text-emerald-400 underline underline-offset-2 hover:text-emerald-200 transition-colors">
            {value} ↗
          </a>
        ) : value}
      </span>
    </div>
  );
}

function VerifyPanel({ bet, data, loading }: {
  bet: BetRecord; data: VerifyData | null; loading: boolean;
}) {
  return (
    <div className="border border-emerald-900/30 rounded-lg px-4 py-3 bg-[#030a03]/60 mt-1 mb-2">
      {loading ? (
        <motion.p
          className="text-[11px] font-mono text-emerald-700"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.3, repeat: Infinity }}
        >
          fetching on-chain data…
        </motion.p>
      ) : (
        <>
          <p className="text-[9px] font-mono uppercase tracking-[0.2em] text-emerald-800 mb-2">
            on-chain proof
          </p>
          <VRow label="commitment"
            value={abbrev(bet.commitment)}
            href={`${ES}/address/${CONTRACT_ADDRESS}#events`}
          />
          <VRow label="commit block"
            value={<span className="text-emerald-400">#{bet.commitBlock.toLocaleString()}</span>}
            href={`${ES}/block/${bet.commitBlock}`}
          />
          <VRow label="commit tx"
            value={data?.commitTxHash ? abbrev(data.commitTxHash) : <span className="text-emerald-800">not found</span>}
            href={data?.commitTxHash ? `${ES}/tx/${data.commitTxHash}` : undefined}
          />
          <VRow label="block hash"
            value={data?.blockHash ? abbrev(data.blockHash) : <span className="text-emerald-800">not found</span>}
            href={data?.blockHash ? `${ES}/block/${bet.commitBlock}` : undefined}
          />
          <VRow label="reveal tx"
            value={data?.revealTxHash ? abbrev(data.revealTxHash) : "search on Etherscan"}
            href={data?.revealTxHash
              ? `${ES}/tx/${data.revealTxHash}`
              : `${ES}/address/${CONTRACT_ADDRESS}?fromBlock=${bet.commitBlock}&toBlock=${Number(bet.commitBlock) + 15}`}
          />
          <VRow label="formula"
            value={<span className="text-emerald-700">uint8(keccak256(blockHash ‖ commitment)) % 2</span>}
          />
          <VRow label="result"
            value={
              <span className={bet.won ? "text-emerald-400" : "text-red-400"}>
                {sideLabel(bet.result)} ({bet.result})
                <span className={`ml-2 ${bet.won ? "text-emerald-600" : "text-red-600"}`}>
                  — {bet.won ? "correct prediction ✓" : "incorrect prediction ✗"}
                </span>
              </span>
            }
          />
        </>
      )}
    </div>
  );
}

// ── Bet row ───────────────────────────────────────────────────────────────────

function SideCell({ side }: { side: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {side === 0
        ? <HouseIcon    className="w-4 h-4 text-white/55 shrink-0"/>
        : <HexChainIcon className="w-4 h-4 text-white/55 shrink-0"/>
      }
      <span className="text-white/65">{sideLabel(side)}</span>
    </span>
  );
}

function BetRow({ bet, i, player }: {
  bet: BetRecord; i: number; player: `0x${string}` | undefined;
}) {
  const [open,       setOpen]       = useState(false);
  const [verifyData, setVerifyData] = useState<VerifyData | null>(null);
  const [fetching,   setFetching]   = useState(false);
  const publicClient = usePublicClient();
  const won = bet.won;

  async function handleVerify() {
    const next = !open;
    setOpen(next);
    // Only fetch once, only when opening
    if (!next || verifyData || fetching || !player || !publicClient) return;

    setFetching(true);
    try {
      const [block, commitLogs, revealLogs] = await Promise.all([
        publicClient.getBlock({ blockNumber: bet.commitBlock }),
        publicClient.getLogs({
          address:   CONTRACT_ADDRESS,
          event:     BET_COMMITTED_EVENT,
          args:      { player },
          fromBlock: bet.commitBlock,
          toBlock:   bet.commitBlock,
        }),
        publicClient.getLogs({
          address:   CONTRACT_ADDRESS,
          event:     BET_RESOLVED_EVENT,
          args:      { player },
          // Reveal fires in the next block; search a small window
          fromBlock: bet.commitBlock + 1n,
          toBlock:   bet.commitBlock + 15n,
        }),
      ]);

      // Match commit by commitment hash, reveal by timestamp
      const commitLog = commitLogs.find(l => l.args.commitment === bet.commitment);
      const revealLog = revealLogs.find(l => l.args.timestamp  === bet.timestamp);

      setVerifyData({
        blockHash:    block.hash         ?? null,
        commitTxHash: commitLog?.transactionHash ?? null,
        revealTxHash: revealLog?.transactionHash ?? null,
      });
    } catch { /* RPC error — show "—" gracefully */ }
    setFetching(false);
  }

  return (
    <>
      <motion.tr
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: i * 0.05, duration: 0.2 }}
        className={cn(
          "border-b border-white/[0.06] transition-colors",
          open ? "bg-emerald-950/10" : "hover:bg-white/[0.02]"
        )}
      >
        {/* Result badge */}
        <td className="py-3 px-4">
          <span className={cn(
            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
            won ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"
          )}>
            {won ? "✓ Won" : "✗ Lost"}
          </span>
        </td>

        {/* Choice → Outcome */}
        <td className="py-3 px-4 text-sm">
          <SideCell side={bet.choice}/>
          <span className="text-slate-600 mx-1.5">→</span>
          <SideCell side={bet.result}/>
        </td>

        {/* Bet */}
        <td className="py-3 px-4 text-sm text-slate-300">
          {formatETH(bet.amount)} ETH
        </td>

        {/* P&L */}
        <td className={cn("py-3 px-4 text-sm font-medium", won ? "text-emerald-400" : "text-red-400")}>
          {won ? `+${formatETH(bet.payout)}` : `-${formatETH(bet.amount)}`} ETH
        </td>

        {/* Time */}
        <td className="py-3 px-4 text-xs text-slate-500">
          {formatTimestamp(bet.timestamp)}
        </td>

        {/* Verify toggle */}
        <td className="py-3 px-4">
          <button
            onClick={handleVerify}
            className={cn(
              "flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider",
              "rounded px-2 py-1 border transition-colors",
              open
                ? "text-emerald-400 border-emerald-800/50 bg-emerald-950/50"
                : "text-slate-600 border-white/[0.05] bg-white/[0.02] hover:text-emerald-600 hover:border-emerald-900/40"
            )}
          >
            {/* Eye icon */}
            <svg viewBox="0 0 12 12" fill="none" className="w-2.5 h-2.5 shrink-0">
              <ellipse cx="6" cy="6" rx="5" ry="3.5" stroke="currentColor" strokeWidth="1"/>
              <circle  cx="6" cy="6" r="1.5"          stroke="currentColor" strokeWidth="1"/>
            </svg>
            {open ? "hide" : "verify"}
          </button>
        </td>
      </motion.tr>

      {/* Expandable verify panel — rendered as a second <tr> */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.tr key="verify-row">
            <td colSpan={6} className="p-0 border-b border-white/[0.06]">
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-2">
                  <VerifyPanel bet={bet} data={verifyData} loading={fetching}/>
                </div>
              </motion.div>
            </td>
          </motion.tr>
        )}
      </AnimatePresence>
    </>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function BetHistory() {
  const { isConnected, address } = useAccount();
  const { betHistory } = useCoinFlip();
  const history = [...(betHistory as BetRecord[])].reverse();

  if (!isConnected) return null;

  return (
    <section id="history" className="py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-white mb-2">Recent Bets</h2>
        <p className="text-sm text-slate-500 mb-6">
          All results are verifiable on-chain. Showing your last {history.length} bets.
        </p>

        <Card className="overflow-hidden">
          {history.length === 0 ? (
            <div className="py-16 text-center text-slate-500">
              <div className="text-4xl mb-3">🎲</div>
              <p>No bets yet. Place your first flip!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/[0.08]">
                    {["Result", "Choice → Outcome", "Bet", "P&L", "Time", ""].map((h) => (
                      <th key={h}
                          className="py-3 px-4 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((bet, i) => (
                    <BetRow
                      key={`${bet.commitBlock}-${i}`}
                      bet={bet}
                      i={i}
                      player={address}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Summary strip */}
        {history.length > 0 && (() => {
          const wins    = history.filter(b => b.won).length;
          const losses  = history.length - wins;
          const netPnl  = history.reduce((acc, b) => acc + (b.won ? b.payout - b.amount : -b.amount), 0n);
          const positive = netPnl >= 0n;
          return (
            <div className="mt-4 flex flex-wrap gap-6 text-sm text-slate-400">
              <span>Total: <strong className="text-white">{history.length}</strong></span>
              <span>Wins: <strong className="text-emerald-400">{wins}</strong></span>
              <span>Losses: <strong className="text-red-400">{losses}</strong></span>
              <span>Net P&L:{" "}
                <strong className={positive ? "text-emerald-400" : "text-red-400"}>
                  {positive ? "+" : ""}{formatETH(netPnl)} ETH
                </strong>
              </span>
            </div>
          );
        })()}
      </div>
    </section>
  );
}
