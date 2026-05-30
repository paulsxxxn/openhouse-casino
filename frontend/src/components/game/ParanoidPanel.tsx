"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { keccak256, encodePacked } from "viem";
import { usePublicClient, useBlockNumber } from "wagmi";
import type { GamePhase, PendingBetCache, BetResult } from "@/types";

interface Props {
  phase:              GamePhase;
  pendingCache:       PendingBetCache | null;
  commitTxHash:       `0x${string}` | undefined;
  revealTxHash:       `0x${string}` | undefined;
  onChainCommitBlock: bigint | null;
  lastResult:         BetResult | null;
}

const ES = "https://sepolia.etherscan.io";

function abbrev(h: string | null | undefined, n = 12): string {
  return h ? `${h.slice(0, n)}…` : "—";
}

// ── Primitive sub-components ──────────────────────────────────────────────────

function Row({
  label, value, href,
}: {
  label: string;
  value: React.ReactNode;
  href?: string;
}) {
  return (
    <div className="grid text-[11px] font-mono leading-[1.75]"
         style={{ gridTemplateColumns: "8rem 1fr" }}>
      <span className="text-emerald-800 pr-2 shrink-0 py-px">{label}</span>
      <span className="text-emerald-300 break-all min-w-0 py-px">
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

function SectionHead({ label, done, active }: {
  label: string; done: boolean; active: boolean;
}) {
  const dot   = done ? "✓" : active ? "▸" : "○";
  const color = done
    ? "text-emerald-500"
    : active
    ? "text-amber-500/75"
    : "text-emerald-900";
  return (
    <div className="flex items-center gap-1.5 pt-3.5 pb-1.5">
      <span className={`text-[10px] font-mono ${color}`}>{dot}</span>
      <span className={`text-[9px] font-mono uppercase tracking-[0.2em] ${color}`}>
        {label}
      </span>
      <div className="flex-1 h-px bg-emerald-900/45 ml-0.5" />
    </div>
  );
}

function Pend() {
  return (
    <motion.span
      className="text-[11px] font-mono text-amber-500/60"
      animate={{ opacity: [0.35, 1, 0.35] }}
      transition={{ duration: 1.4, repeat: Infinity }}
    >
      pending…
    </motion.span>
  );
}

function WaitBar({ ready }: { ready: boolean }) {
  return (
    <div className="relative h-[3px] w-full rounded-full bg-emerald-950 overflow-hidden mt-2 mb-0.5">
      {ready ? (
        <div className="h-full w-full rounded-full bg-emerald-600/65" />
      ) : (
        <motion.div
          className="absolute top-0 h-full rounded-full bg-gradient-to-r from-transparent via-emerald-500/70 to-transparent"
          style={{ width: "45%" }}
          animate={{ left: ["-45%", "115%"] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
        />
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ParanoidPanel({
  phase, pendingCache, commitTxHash, revealTxHash, onChainCommitBlock, lastResult,
}: Props) {
  const [open,      setOpen]      = useState(true);
  const [blockHash, setBlockHash] = useState<string | null>(null);
  const publicClient = usePublicClient();

  // Watch new blocks only while waiting for reveal eligibility
  const { data: currentBlock } = useBlockNumber({
    watch: phase === "commit_confirmed",
    query: { enabled: phase === "commit_confirmed" },
  });

  // Reset + reopen on each new bet
  useEffect(() => {
    if (phase === "committing") { setOpen(true); setBlockHash(null); }
  }, [phase]);

  // Fetch the hash of the commit block (source of on-chain randomness)
  useEffect(() => {
    if (!onChainCommitBlock || !publicClient || blockHash) return;
    publicClient
      .getBlock({ blockNumber: onChainCommitBlock })
      .then(b => setBlockHash(b.hash ?? null))
      .catch(() => {});
  }, [onChainCommitBlock, publicClient, blockHash]);

  // Commitment hash recomputed client-side — same formula as the contract
  const commitment = useMemo<string | null>(() => {
    if (!pendingCache?.secret || !pendingCache?.playerAddress) return null;
    try {
      return keccak256(encodePacked(
        ["uint8", "bytes32", "address"],
        [
          pendingCache.choice as number,
          pendingCache.secret,
          pendingCache.playerAddress as `0x${string}`,
        ]
      ));
    } catch { return null; }
  }, [pendingCache]);

  // Derived phase flags
  const commitDone   = !!commitTxHash && !!onChainCommitBlock;
  const waitingShown = commitDone;
  const waitingDone  = phase === "revealing" || phase === "result";
  const revealShown  = phase === "revealing" || phase === "result";
  const revealDone   = !!revealTxHash;

  const needBlock  = onChainCommitBlock ? onChainCommitBlock + 1n : null;
  const blockReady = waitingDone ||
    (currentBlock !== undefined && needBlock !== null && currentBlock >= needBlock);

  const sideLabel = (n: number | undefined) =>
    n === 0 ? "HEADS (0)" : n === 1 ? "TAILS (1)" : "—";

  return (
    <div className="rounded-xl border border-emerald-900/35 bg-[#030a03] overflow-hidden text-sm">

      {/* ── Title bar ── */}
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-2.5
                   bg-emerald-950/50 hover:bg-emerald-950/80 border-b border-emerald-900/30
                   transition-colors"
      >
        <div className="flex items-center gap-2 text-emerald-500">
          {/* Eye icon */}
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 shrink-0">
            <ellipse cx="8" cy="8" rx="7" ry="5" stroke="currentColor" strokeWidth="1.2"/>
            <circle  cx="8" cy="8" r="2.2"       stroke="currentColor" strokeWidth="1.2"/>
            <circle  cx="8" cy="8" r="0.8"        fill="currentColor"/>
          </svg>
          <span className="text-[9.5px] uppercase tracking-[0.2em] font-mono font-semibold">
            Verify This Bet
          </span>
        </div>
        <span className="text-[9.5px] text-emerald-800 font-mono select-none">
          {open ? "[ − ]" : "[ + ]"}
        </span>
      </button>

      {/* ── Collapsible body ── */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-4 pt-0.5 pb-4">

              {/* ══ COMMIT PHASE ══════════════════════════════════════════ */}
              <SectionHead
                label="commit phase"
                done={commitDone}
                active={phase === "committing"}
              />

              <Row label="secret"
                value={pendingCache
                  ? <span>{abbrev(pendingCache.secret, 12)}
                      <span className="text-emerald-700 ml-2 text-[10px]">(your entropy, never sent on-chain)</span>
                    </span>
                  : "—"}
              />
              <Row label="choice"
                value={pendingCache ? sideLabel(pendingCache.choice) : "—"}
              />
              <Row label="algorithm"
                value={<span className="text-emerald-700">keccak256(uint8(choice) ‖ bytes32(secret) ‖ address(wallet))</span>}
              />
              <Row label="commitment"
                value={commitment
                  ? <span>{abbrev(commitment)}
                      <span className="text-emerald-800 ml-2 text-[10px]">(stored on-chain)</span>
                    </span>
                  : "—"}
              />
              <Row
                label="commit tx"
                value={commitTxHash ? abbrev(commitTxHash) : <Pend />}
                href={commitTxHash ? `${ES}/tx/${commitTxHash}` : undefined}
              />
              <Row label="commit block"
                value={onChainCommitBlock
                  ? <span className="text-emerald-400">#{onChainCommitBlock.toLocaleString()}</span>
                  : <Pend />}
              />

              {/* ══ WAITING FOR RANDOMNESS ════════════════════════════════ */}
              {waitingShown && (
                <>
                  <SectionHead
                    label="waiting for randomness source"
                    done={waitingDone}
                    active={phase === "commit_confirmed"}
                  />

                  <Row label="need block"
                    value={needBlock
                      ? <span className="text-emerald-500">&gt; #{onChainCommitBlock!.toLocaleString()}</span>
                      : "—"}
                  />
                  <Row label="current block"
                    value={
                      <span className={blockReady ? "text-emerald-400" : "text-amber-400/80"}>
                        {currentBlock
                          ? <>#{currentBlock.toLocaleString()}
                              <span className="ml-2">
                                {blockReady
                                  ? <span className="text-emerald-500">✓ ready to reveal</span>
                                  : <motion.span
                                      className="text-amber-500/70"
                                      animate={{ opacity: [0.4, 1, 0.4] }}
                                      transition={{ duration: 1.2, repeat: Infinity }}>
                                      polling…
                                    </motion.span>
                                }
                              </span>
                            </>
                          : waitingDone ? <span className="text-emerald-500">resolved</span> : <Pend />
                        }
                      </span>
                    }
                  />
                  <Row label="entropy source"
                    value={<span className="text-emerald-700">blockhash(#{onChainCommitBlock?.toLocaleString() ?? "?"}) — determined by the next miner</span>}
                  />
                  <WaitBar ready={blockReady} />
                </>
              )}

              {/* ══ REVEAL PHASE ══════════════════════════════════════════ */}
              {revealShown && (
                <>
                  <SectionHead
                    label="reveal phase"
                    done={revealDone}
                    active={phase === "revealing"}
                  />

                  <Row
                    label="reveal tx"
                    value={revealTxHash ? abbrev(revealTxHash) : <Pend />}
                    href={revealTxHash ? `${ES}/tx/${revealTxHash}` : undefined}
                  />
                  <Row label="block hash"
                    value={blockHash
                      ? <span className="text-emerald-400">{abbrev(blockHash)}</span>
                      : <span className="text-emerald-800">fetching from RPC…</span>}
                  />
                  <Row label="formula"
                    value={<span className="text-emerald-700">uint8(keccak256(blockHash ‖ commitment)) % 2</span>}
                  />
                  <Row label="commitment"
                    value={commitment
                      ? <span className="text-emerald-700">{abbrev(commitment)}</span>
                      : "—"}
                  />
                  {lastResult && (
                    <Row label="result"
                      value={
                        <span className={lastResult.won ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                          {sideLabel(lastResult.result)}
                          <span className="ml-2 font-normal">
                            {lastResult.won ? "✓ you predicted correctly" : "✗ incorrect prediction"}
                          </span>
                        </span>
                      }
                    />
                  )}
                </>
              )}

              {/* ── Footer link ── */}
              <div className="mt-3 pt-2 border-t border-emerald-900/30">
                <a
                  href={`${ES}/address/${pendingCache?.playerAddress ?? ""}`}
                  target="_blank" rel="noopener noreferrer"
                  className="text-[9.5px] font-mono text-emerald-900 hover:text-emerald-700 transition-colors"
                >
                  verify independently on Etherscan ↗
                </a>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
