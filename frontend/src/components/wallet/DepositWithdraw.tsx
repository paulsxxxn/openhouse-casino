"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useAccount, useBalance } from "wagmi";
import { parseEther, formatEther } from "viem";
import { useCoinFlip } from "@/hooks/useCoinFlip";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn, formatETH, formatETHFull } from "@/lib/utils";

type Tab = "deposit" | "withdraw";

export function DepositWithdraw() {
  const { address, isConnected } = useAccount();
  const { data: walletBalance } = useBalance({ address, query: { enabled: !!address } });

  const {
    playerBalance,
    deposit,
    withdraw,
    depositSending,
    withdrawSending,
    depositConfirmed,
    withdrawConfirmed,
    depositTxHash,
    withdrawTxHash,
  } = useCoinFlip();

  const [tab,    setTab]    = useState<Tab>("deposit");
  const [amount, setAmount] = useState("0.05");

  if (!isConnected) return null;

  const amountWei = (() => {
    try { return parseEther(amount); } catch { return 0n; }
  })();

  const walletEth = walletBalance ? parseFloat(walletBalance.formatted) : 0;
  const canDeposit =
    amountWei > 0n &&
    walletBalance &&
    amountWei <= walletBalance.value &&
    !depositSending;

  const canWithdraw =
    amountWei > 0n &&
    amountWei <= playerBalance &&
    !withdrawSending;

  const confirmed = tab === "deposit" ? depositConfirmed : withdrawConfirmed;
  const txHash    = tab === "deposit" ? depositTxHash   : withdrawTxHash;
  const isSending = tab === "deposit" ? depositSending  : withdrawSending;

  const PRESETS_DEPOSIT  = ["0.01", "0.05", "0.1", "0.5"];
  const PRESETS_WITHDRAW = ["0.01", "0.05", "0.1"];

  const presets = tab === "deposit" ? PRESETS_DEPOSIT : PRESETS_WITHDRAW;

  function handleMax() {
    if (tab === "deposit" && walletBalance) {
      // Leave 0.01 ETH for gas
      const maxDeposit = walletBalance.value - parseEther("0.01");
      setAmount(maxDeposit > 0n ? formatEther(maxDeposit).slice(0, 8) : "0");
    } else {
      setAmount(formatEther(playerBalance).slice(0, 8));
    }
  }

  function handleSubmit() {
    if (tab === "deposit") deposit(amount);
    else withdraw(amountWei);
  }

  return (
    <section id="deposit" className="py-4">
      <div className="mx-auto max-w-lg px-4 sm:px-6">
        <Card className="overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-casino-border">
            {(["deposit", "withdraw"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "flex-1 py-3.5 text-sm font-semibold capitalize transition-all",
                  tab === t
                    ? "text-casino-gold border-b-2 border-casino-gold bg-casino-gold/5"
                    : "text-slate-500 hover:text-slate-300"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="p-6 space-y-5">
            {/* Balances */}
            <div className="flex justify-between text-sm">
              <div className="text-slate-400">
                Wallet: <span className="text-white font-medium">
                  {walletEth.toFixed(4)} ETH
                </span>
              </div>
              <div className="text-slate-400">
                Casino: <span className="text-casino-gold font-medium">
                  {formatETH(playerBalance)} ETH
                </span>
              </div>
            </div>

            {/* Amount input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-slate-500 uppercase tracking-wider">Amount (ETH)</label>
                <button
                  onClick={handleMax}
                  className="text-xs text-casino-gold hover:text-casino-gold/80 transition-colors"
                >
                  MAX
                </button>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  step="0.01"
                  min="0.001"
                  placeholder="0.05"
                  className={cn(
                    "w-full rounded-xl border bg-white/[0.04] px-4 py-3 pr-16 text-lg font-semibold text-white",
                    "placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-casino-gold/40",
                    "border-casino-border"
                  )}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">ETH</span>
              </div>

              {/* Presets */}
              <div className="flex gap-2 mt-2">
                {presets.map((p) => (
                  <button
                    key={p}
                    onClick={() => setAmount(p)}
                    className={cn(
                      "flex-1 rounded-lg border py-1 text-xs font-medium transition-all",
                      amount === p
                        ? "border-casino-gold text-casino-gold bg-casino-gold/10"
                        : "border-white/[0.08] text-white/30 hover:border-casino-gold/30 hover:text-slate-300"
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Validation messages */}
            <AnimatePresence>
              {tab === "deposit" && amountWei > 0n && walletBalance && amountWei > walletBalance.value && (
                <motion.p
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-xs text-red-400"
                >
                  Insufficient wallet balance.
                </motion.p>
              )}
              {tab === "withdraw" && amountWei > playerBalance && (
                <motion.p
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-xs text-red-400"
                >
                  Insufficient casino balance. Available: {formatETHFull(playerBalance)}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Submit button */}
            <Button
              variant={tab === "deposit" ? "purple" : "gold"}
              size="lg"
              className="w-full"
              onClick={handleSubmit}
              disabled={tab === "deposit" ? !canDeposit : !canWithdraw}
              loading={isSending}
            >
              {isSending
                ? `${tab === "deposit" ? "Depositing" : "Withdrawing"}…`
                : tab === "deposit"
                ? `Deposit ${amount || "0"} ETH`
                : `Withdraw ${amount || "0"} ETH`
              }
            </Button>

            {/* Success message */}
            <AnimatePresence>
              {confirmed && txHash && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-center"
                >
                  <p className="text-emerald-400 text-sm font-medium">
                    {tab === "deposit" ? "Deposit" : "Withdrawal"} confirmed!
                  </p>
                  <a
                    href={`https://sepolia.etherscan.io/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-casino-gold/70 hover:text-casino-gold mt-1 block"
                  >
                    View on Etherscan ↗
                  </a>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Info */}
            {tab === "deposit" && (
              <p className="text-xs text-slate-600 text-center">
                Deposited ETH is held by the smart contract and can be withdrawn anytime.
              </p>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
