import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatEther } from "viem";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatETH(wei: bigint | undefined | null, decimals = 4): string {
  if (wei == null) return "0";
  const eth = parseFloat(formatEther(wei));
  return eth.toFixed(decimals).replace(/\.?0+$/, "");
}

export function formatETHFull(wei: bigint | undefined | null): string {
  return `${formatETH(wei)} ETH`;
}

export function shortenAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function sideLabel(side: number): string {
  return side === 0 ? "Heads" : "Tails";
}

export function sideEmoji(side: number): string {
  return side === 0 ? "👑" : "🌐";
}

export function formatTimestamp(ts: bigint): string {
  const date = new Date(Number(ts) * 1000);
  return date.toLocaleString(undefined, {
    month: "short",
    day:   "numeric",
    hour:  "2-digit",
    minute:"2-digit",
  });
}

/** Parses a contract revert reason into a user-friendly message */
export function parseContractError(err: unknown): string {
  const msg = String(err);
  if (msg.includes("InsufficientPlayerBalance")) return "Insufficient casino balance. Please deposit first.";
  if (msg.includes("InsufficientHouseBalance"))  return "Casino is low on funds. Try a smaller bet.";
  if (msg.includes("InvalidBetAmount"))          return "Bet must be between 0.01 and 0.1 ETH.";
  if (msg.includes("BetAlreadyPending"))         return "You have a pending bet. Please reveal it first.";
  if (msg.includes("InvalidReveal"))             return "INVALID_REVEAL";
  if (msg.includes("WaitForNextBlock"))          return "Bet was just committed. Wait for the next block.";
  if (msg.includes("BetExpired"))                return "Bet expired (>255 blocks). Use Cancel Expired Bet.";
  if (msg.includes("NoPendingBet"))              return "No pending bet found.";
  if (msg.includes("User rejected"))             return "Transaction rejected.";
  if (msg.includes("user rejected"))             return "Transaction rejected.";
  if (msg.includes("insufficient funds"))        return "Insufficient ETH for gas.";
  return "Transaction failed. Please try again.";
}

export function isInvalidRevealError(msg: string) {
  return msg === "INVALID_REVEAL";
}
