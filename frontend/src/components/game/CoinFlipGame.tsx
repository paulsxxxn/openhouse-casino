"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAccount, useChainId, useBlockNumber, useSwitchChain } from "wagmi";
import { sepolia } from "wagmi/chains";
import { formatEther } from "viem";
import { Coin } from "./Coin";
import { ParanoidPanel } from "./ParanoidPanel";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCoinFlip } from "@/hooks/useCoinFlip";
import { cn, formatETHFull, isInvalidRevealError } from "@/lib/utils";
import { SUPPORTED_CHAIN_ID } from "@/lib/contract";
import type { CoinSide } from "@/types";

const BET_PRESETS = ["0.01", "0.025", "0.05", "0.1"];

import { HouseIcon, HexChainIcon } from "./CoinIcons";

export function CoinFlipGame() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const isWrongNetwork = isConnected && chainId !== SUPPORTED_CHAIN_ID;
  const { switchChain, isPending: isSwitching } = useSwitchChain();

  const {
    phase, lastResult, errorMsg, isLoading,
    hasPendingBet, pendingCache, onChainCommitBlock,
    playerBalance,
    revealSending, commitSending,
    commitTxHash, revealTxHash,
    placeBet, manualReveal, cancelExpiredBet, resetGame,
  } = useCoinFlip();

  // Block countdown for InvalidReveal / expiry case
  const { data: currentBlock } = useBlockNumber({
    watch: true,
    query: { enabled: errorMsg === "INVALID_REVEAL" && !!hasPendingBet },
  });
  const blocksUntilExpiry = onChainCommitBlock && currentBlock
    ? Math.max(0, 255 - Number(currentBlock - onChainCommitBlock))
    : null;
  const canCancel = blocksUntilExpiry !== null && blocksUntilExpiry === 0;

  const [selectedSide, setSelectedSide]     = useState<CoinSide>(0);
  const [betAmountEth,  setBetAmountEth]    = useState("0.01");

  const betWei    = BigInt(Math.round(parseFloat(betAmountEth) * 1e18));
  const canAfford = playerBalance >= betWei;
  const canBet    = isConnected && !isWrongNetwork && canAfford && !isLoading && !hasPendingBet;

  function handleFlip() {
    if (!canBet) return;
    placeBet(selectedSide, betAmountEth);
  }

  // ── Not connected ──────────────────────────────────────────────────────────
  if (!isConnected) {
    return (
      <Card className="p-12 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-casino-purple/10 border border-white/10">
          <span className="text-3xl">🔗</span>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Connect Your Wallet</h3>
        <p className="text-slate-400 text-sm max-w-xs mx-auto">
          Connect MetaMask on Sepolia testnet to deposit ETH and start playing.
        </p>
      </Card>
    );
  }

  // ── Wrong network ──────────────────────────────────────────────────────────
  if (isWrongNetwork) {
    return (
      <Card className="p-12 text-center border-amber-500/20">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/10 border border-amber-500/30">
          <span className="text-3xl">⛓️</span>
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Wrong Network</h3>
        <p className="text-slate-400 text-sm mb-6 max-w-xs mx-auto">
          This game runs on Ethereum Sepolia testnet. Switch networks to continue.
        </p>
        <Button
          variant="gold"
          onClick={() => switchChain?.({ chainId: sepolia.id })}
          loading={isSwitching}
        >
          Switch to Sepolia
        </Button>
      </Card>
    );
  }

  return (
    <Card glow="blue" className="p-6 sm:p-8 relative overflow-hidden">
      {/* Ambient top glow */}
      <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-40 w-80 bg-casino-purple/8 blur-3xl" />

      <div className="relative space-y-8">
        {/* Coin */}
        <Coin
          phase={phase}
          result={lastResult?.result ?? null}
          choice={lastResult?.choice ?? selectedSide}
        />

        {/* Paranoid mode — live transparency panel */}
        <AnimatePresence>
          {phase !== "idle" && (
            <motion.div
              key="paranoid"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25 }}
            >
              <ParanoidPanel
                phase={phase}
                pendingCache={pendingCache}
                commitTxHash={commitTxHash}
                revealTxHash={revealTxHash}
                onChainCommitBlock={onChainCommitBlock}
                lastResult={lastResult}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result details */}
        <AnimatePresence mode="wait">
          {phase === "result" && lastResult && (
            <motion.div
              key="result-panel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "rounded-xl p-4 text-center border",
                lastResult.won
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-red-500/10 border-red-500/20"
              )}
            >
              {lastResult.won ? (
                <p className="text-emerald-400 font-semibold">
                  Won {formatETHFull(lastResult.payout)}! ({formatEther(lastResult.amount)} ETH bet at 1.9×)
                </p>
              ) : (
                <p className="text-red-400 font-semibold">
                  Lost {formatETHFull(lastResult.amount)}
                </p>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="mt-3"
                onClick={resetGame}
              >
                Play Again
              </Button>
            </motion.div>
          )}

          {/* InvalidReveal error — secret is lost/corrupted */}
          {phase === "error" && errorMsg && isInvalidRevealError(errorMsg) && (
            <motion.div
              key="invalid-reveal-panel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 space-y-3"
            >
              <p className="text-red-400 font-semibold text-sm">Bet secret mismatch</p>
              <p className="text-slate-400 text-xs leading-relaxed">
                The secret stored in this browser doesn&apos;t match the on-chain commitment.
                This usually happens when the page was refreshed or the browser storage was cleared after committing.
              </p>
              {blocksUntilExpiry !== null && (
                <div className={cn(
                  "rounded-lg px-4 py-2.5 text-center text-xs font-medium",
                  canCancel
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-slate-800 text-slate-400"
                )}>
                  {canCancel
                    ? "Bet has expired — you can cancel for a refund"
                    : `Expires in ~${blocksUntilExpiry} blocks (~${Math.ceil(blocksUntilExpiry * 12 / 60)} min) — then you can cancel for a refund`
                  }
                </div>
              )}
              <div className="flex gap-2 justify-center pt-1">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={cancelExpiredBet}
                  disabled={!canCancel}
                  title={canCancel ? "Cancel and receive refund" : "Available after expiry"}
                >
                  Cancel &amp; Refund
                </Button>
                <Button variant="ghost" size="sm" onClick={resetGame}>
                  Dismiss
                </Button>
              </div>
            </motion.div>
          )}

          {/* Generic error */}
          {phase === "error" && errorMsg && !isInvalidRevealError(errorMsg) && (
            <motion.div
              key="error-panel"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl border border-red-500/25 bg-red-500/8 p-5"
            >
              <div className="flex items-start gap-3">
                <span className="text-red-400 text-lg mt-0.5 shrink-0">⚠</span>
                <div className="flex-1 min-w-0">
                  <p className="text-red-400 text-sm font-medium mb-0.5">Transaction failed</p>
                  <p className="text-slate-400 text-xs leading-relaxed">{errorMsg}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" className="mt-4 w-full" onClick={resetGame}>
                Try Again
              </Button>
            </motion.div>
          )}

          {/* Pending bet — auto-reveal in progress, manual fallback available */}
          {hasPendingBet && pendingCache && phase === "commit_confirmed" && (
            <motion.div
              key="pending-reveal"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl border border-amber-500/25 bg-amber-500/8 p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <p className="text-amber-400 text-sm font-medium">Waiting for next block</p>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Committed <span className="text-white font-medium">{pendingCache.amount} ETH</span>.
                Auto-reveal fires as soon as the next Sepolia block is mined (~12 s).
              </p>
              <Button
                variant="gold"
                size="sm"
                className="w-full"
                onClick={manualReveal}
                loading={revealSending}
                disabled={revealSending}
              >
                Reveal Now
              </Button>
            </motion.div>
          )}

          {/* Recovery: pending bet on-chain but no secret in this browser */}
          {hasPendingBet && !pendingCache && phase === "idle" && (
            <motion.div
              key="pending-no-secret"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl border border-red-500/25 bg-red-500/8 p-5 space-y-3"
            >
              <div className="flex items-start gap-3">
                <span className="text-red-400 text-lg mt-0.5 shrink-0">⚠</span>
                <div>
                  <p className="text-red-400 text-sm font-medium mb-0.5">Pending bet — secret missing</p>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    A committed bet exists on-chain but the secret is not stored in this browser.
                    After 255 blocks have passed you can cancel for a full refund.
                  </p>
                </div>
              </div>
              <Button variant="danger" size="sm" className="w-full" onClick={cancelExpiredBet}>
                Cancel &amp; Refund
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game controls — hidden during active game */}
        {(phase === "idle" || phase === "result") && (
          <div className="space-y-6">
            {/* Side selection */}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-3 uppercase tracking-wider">
                Choose Your Side
              </label>
              <div className="grid grid-cols-2 gap-3">
                {([0, 1] as CoinSide[]).map((side) => {
                  const selected = selectedSide === side;
                  return (
                    <button
                      key={side}
                      onClick={() => setSelectedSide(side)}
                      className="relative flex flex-col items-center gap-3 rounded-xl p-5 transition-all duration-200"
                      style={selected ? {
                        background: "linear-gradient(#0c1428, #0c1428) padding-box, linear-gradient(135deg, #b8912a 0%, #f5dc82 50%, #b8912a 100%) border-box",
                        border: "1.5px solid transparent",
                        boxShadow: "0 0 0 1px rgba(201,168,76,0.1), 0 4px 28px rgba(201,168,76,0.22)",
                      } : {
                        border: "1.5px solid rgba(255,255,255,0.07)",
                        background: "rgba(255,255,255,0.03)",
                      }}
                    >
                      {side === 0
                        ? <HouseIcon    className={cn("w-10 h-10 transition-colors duration-200", selected ? "text-casino-gold" : "text-white/40")}/>
                        : <HexChainIcon className={cn("w-10 h-10 transition-colors duration-200", selected ? "text-casino-gold" : "text-white/40")}/>
                      }
                      <span className={cn("text-sm font-semibold tracking-wide transition-colors duration-200",
                        selected ? "text-casino-gold" : "text-white/35")}>
                        {side === 0 ? "Heads" : "Tails"}
                      </span>
                      {selected && (
                        <div className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-casino-gold"/>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bet amount */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                  Bet Amount
                </label>
                <span className="text-xs text-slate-500">
                  Balance: {formatETHFull(playerBalance)}
                </span>
              </div>

              {/* Presets — 4-col on sm+, 2-col on tiny phones */}
              <div className="grid grid-cols-4 bet-presets-grid gap-2 mb-3">
                {BET_PRESETS.map((p) => (
                  <button
                    key={p}
                    onClick={() => setBetAmountEth(p)}
                    className={cn(
                      "rounded-lg border py-1.5 text-xs font-medium transition-all",
                      betAmountEth === p
                        ? "border-casino-gold text-casino-gold bg-casino-gold/10"
                        : "border-white/[0.08] text-white/40 hover:border-casino-gold/40"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Slider */}
              <input
                type="range"
                min="0.01"
                max="0.1"
                step="0.005"
                value={betAmountEth}
                onChange={(e) => setBetAmountEth(parseFloat(e.target.value).toFixed(3))}
                className="w-full h-2 appearance-none rounded-full bg-white/[0.06] cursor-pointer accent-casino-gold"
              />

              {/* Payout preview */}
              <div className="mt-3 flex justify-between text-xs">
                <span className="text-slate-500">Bet: <span className="text-white">{betAmountEth} ETH</span></span>
                <span className="text-slate-500">
                  Win: <span className="text-emerald-400 font-medium">
                    {(parseFloat(betAmountEth) * 1.9).toFixed(4)} ETH
                  </span>
                </span>
              </div>

              {!canAfford && (
                <p className="mt-2 text-xs text-red-400">
                  Insufficient casino balance. Deposit ETH first.
                </p>
              )}
            </div>

            {/* Flip button */}
            <Button
              variant="gold"
              size="lg"
              className="w-full text-lg"
              onClick={handleFlip}
              disabled={!canBet}
              loading={isLoading}
            >
              {isLoading ? "Flipping…" : (
                <span className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="8" cy="8" r="6.5" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.2"/>
                    <circle cx="8" cy="8" r="3.5" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.6"/>
                  </svg>
                  Flip Coin
                </span>
              )}
            </Button>

            {/* TX links */}
            {(commitTxHash || revealTxHash) && (
              <div className="text-center space-y-1">
                {commitTxHash && (
                  <a
                    href={`https://sepolia.etherscan.io/tx/${commitTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-xs text-casino-gold/60 hover:text-casino-gold transition-colors"
                  >
                    Commit tx ↗ {commitTxHash.slice(0, 10)}…
                  </a>
                )}
                {revealTxHash && (
                  <a
                    href={`https://sepolia.etherscan.io/tx/${revealTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-xs text-casino-gold/60 hover:text-casino-gold transition-colors"
                  >
                    Reveal tx ↗ {revealTxHash.slice(0, 10)}…
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {/* Tx links during active game */}
        {isLoading && (commitTxHash || revealTxHash) && (
          <div className="text-center space-y-1">
            {commitTxHash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${commitTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs text-casino-gold/60 hover:text-casino-gold"
              >
                Commit tx ↗ {commitTxHash.slice(0, 10)}…
              </a>
            )}
            {revealTxHash && (
              <a
                href={`https://sepolia.etherscan.io/tx/${revealTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs text-casino-gold/60 hover:text-casino-gold"
              >
                Reveal tx ↗ {revealTxHash.slice(0, 10)}…
              </a>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
