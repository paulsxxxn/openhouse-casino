"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  useAccount, useReadContract, useWriteContract,
  useWaitForTransactionReceipt, usePublicClient,
} from "wagmi";
import { keccak256, encodePacked, parseEther, parseEventLogs } from "viem";
import { COIN_FLIP_ABI, CONTRACT_ADDRESS } from "@/lib/contract";
import { parseContractError, isInvalidRevealError } from "@/lib/utils";
import type { BetResult, CoinSide, GamePhase, PendingBetCache } from "@/types";

const STORAGE_KEY = "openhouse_pending_bet";

function savePendingBet(data: PendingBetCache) {
  if (typeof window !== "undefined")
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}
function loadPendingBet(): PendingBetCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function clearPendingBet() {
  if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
}

export function useCoinFlip() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();

  const [phase,         setPhase]       = useState<GamePhase>("idle");
  const [lastResult,    setLastResult]  = useState<BetResult | null>(null);
  const [errorMsg,      setErrorMsg]    = useState<string | null>(null);
  const [pendingCache,  setPendingCache] = useState<PendingBetCache | null>(null);
  const [commitBlock,   setCommitBlock] = useState<bigint | null>(null);
  // On-chain commitBlock used for expiry countdown even when secret is lost
  const [onChainCommitBlock, setOnChainCommitBlock] = useState<bigint | null>(null);

  // Refs for stable polling-loop closures
  const revealFired     = useRef(false);
  const pendingCacheRef = useRef<PendingBetCache | null>(null);
  const revealFnRef     = useRef<((c: PendingBetCache) => void) | null>(null);
  const commitBlockRef  = useRef<bigint | null>(null);
  const phaseRef        = useRef<GamePhase>("idle");

  useEffect(() => { pendingCacheRef.current = pendingCache; }, [pendingCache]);
  useEffect(() => { commitBlockRef.current  = commitBlock;  }, [commitBlock]);
  useEffect(() => { phaseRef.current        = phase;        }, [phase]);

  // ── Contract reads ───────────────────────────────────────────────────────────

  const { data: playerBalance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
    functionName: "balances", args: [address!],
    query: { enabled: !!address },
  });

  const { data: hasPending, refetch: refetchPending } = useReadContract({
    address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
    functionName: "hasPendingBet", args: [address!],
    query: { enabled: !!address },
  });

  const { data: betHistory, refetch: refetchHistory } = useReadContract({
    address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
    functionName: "getBetHistory", args: [address!],
    query: { enabled: !!address },
  });

  // On-chain pending bet — gives us the authoritative commitBlock
  const { data: onChainPendingBet } = useReadContract({
    address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
    functionName: "pendingBets", args: [address!],
    query: { enabled: !!address && !!hasPending },
  });

  // viem returns a plain array for multi-output functions
  const { data: contractInfoRaw } = useReadContract({
    address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
    functionName: "getContractInfo",
    query: { refetchInterval: 15_000 },
  });
  const ci = contractInfoRaw as readonly [bigint, bigint, bigint, bigint] | undefined;
  const contractInfo = ci
    ? { contractBalance: ci[0], houseBalance: ci[1], minBet: ci[2], maxBet: ci[3] }
    : undefined;

  // ── Sync on-chain commitBlock ────────────────────────────────────────────────

  useEffect(() => {
    if (!onChainPendingBet) return;
    // pendingBets tuple: [commitment, amount, commitBlock, ...]
    const cb = (onChainPendingBet as readonly [any, any, bigint, ...any[]])[2];
    if (cb && cb > 0n) setOnChainCommitBlock(cb);
  }, [onChainPendingBet]);

  // ── Pending bet recovery — only runs from idle state ────────────────────────
  // Guarding phase === "idle" prevents re-entry after an error clears the game.

  useEffect(() => {
    if (!isConnected || !hasPending || phase !== "idle") return;

    const cached = loadPendingBet();
    if (!cached) return;

    // Detect wallet-switch: the address in the cache doesn't match current wallet
    if (cached.playerAddress && cached.playerAddress.toLowerCase() !== address?.toLowerCase()) {
      // Wrong wallet — don't auto-reveal; show the "no secret" panel
      setPhase("idle");
      return;
    }

    setPendingCache(cached);
    revealFired.current = false;

    const storedBlock  = cached.commitBlock ? BigInt(cached.commitBlock) : null;
    const onChainBlock = onChainPendingBet
      ? (onChainPendingBet as readonly [any, any, bigint, ...any[]])[2]
      : null;
    const effective = storedBlock ?? onChainBlock ?? null;
    if (effective) setCommitBlock(effective);

    setPhase("commit_confirmed");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isConnected, hasPending, onChainPendingBet]);

  // ── Contract writes ──────────────────────────────────────────────────────────

  const { writeContract: writeCommit,   data: commitTxHash,   isPending: commitSending,
          error: commitSendError,        reset: resetCommit  } = useWriteContract();
  const { writeContract: writeReveal,   data: revealTxHash,   isPending: revealSending,
          error: revealSendError,        reset: resetReveal  } = useWriteContract();
  const { writeContract: writeDeposit,  data: depositTxHash,  isPending: depositSending  } = useWriteContract();
  const { writeContract: writeWithdraw, data: withdrawTxHash, isPending: withdrawSending } = useWriteContract();

  // ── Receipts ─────────────────────────────────────────────────────────────────

  const { isSuccess: commitConfirmed, data: commitReceipt } = useWaitForTransactionReceipt({ hash: commitTxHash });
  const { isSuccess: revealConfirmed, data: revealReceipt } = useWaitForTransactionReceipt({ hash: revealTxHash });
  const { isSuccess: depositConfirmed  } = useWaitForTransactionReceipt({ hash: depositTxHash  });
  const { isSuccess: withdrawConfirmed } = useWaitForTransactionReceipt({ hash: withdrawTxHash });

  // ── Commit confirmed → record block, start polling ───────────────────────────

  useEffect(() => {
    if (!commitConfirmed || !commitReceipt || !pendingCacheRef.current) return;
    const blockNum = commitReceipt.blockNumber;
    setCommitBlock(blockNum);
    setOnChainCommitBlock(blockNum);
    revealFired.current = false;
    const updated: PendingBetCache = {
      ...pendingCacheRef.current,
      commitBlock:   blockNum.toString(),
      playerAddress: address,
    };
    savePendingBet(updated);
    setPendingCache(updated);
    setPhase("commit_confirmed");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commitConfirmed]);

  // ── Polling loop: wait for block > commitBlock then auto-reveal ───────────────

  useEffect(() => {
    if (phase !== "commit_confirmed") return;
    if (!publicClient) return;

    let active = true;

    async function poll() {
      while (active) {
        try {
          const block    = await publicClient!.getBlockNumber();
          const cbRef    = commitBlockRef.current;
          const cache    = pendingCacheRef.current;
          const phaseNow = phaseRef.current;

          if (phaseNow !== "commit_confirmed") break;

          if (!revealFired.current && cache && cbRef !== null && block > cbRef) {
            revealFired.current = true;
            revealFnRef.current?.(cache);
            break;
          }
        } catch { /* RPC blip — retry */ }
        await new Promise<void>((r) => setTimeout(r, 4_000));
      }
    }

    poll();
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, publicClient]);

  // ── Reveal confirmed → parse result ──────────────────────────────────────────

  useEffect(() => {
    if (!revealConfirmed || !revealReceipt) return;
    try {
      const parsed = parseEventLogs({
        abi: COIN_FLIP_ABI, logs: revealReceipt.logs, eventName: "BetResolved",
      });
      if (parsed.length > 0) {
        const { choice, result, won, amount, payout } = parsed[0].args as {
          choice: number; result: number; won: boolean; amount: bigint; payout: bigint;
        };
        // BetResolved emits amount=0 on a loss (no ETH sent to player).
        // Fall back to the locally-cached bet amount so "Lost X ETH" shows correctly.
        const betAmount = amount > 0n
          ? amount
          : pendingCacheRef.current?.amount
            ? parseEther(pendingCacheRef.current.amount)
            : 0n;
        setLastResult({ won, choice: choice as CoinSide, result: result as CoinSide, amount: betAmount, payout });
      }
    } catch { /* show result without details */ }

    setPhase("result");
    clearPendingBet();
    setPendingCache(null);
    setCommitBlock(null);
    setOnChainCommitBlock(null);
    refetchBalance();
    refetchHistory();
    refetchPending();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealConfirmed, revealReceipt]);

  useEffect(() => {
    if (depositConfirmed || withdrawConfirmed) { refetchBalance(); refetchPending(); }
  }, [depositConfirmed, withdrawConfirmed, refetchBalance, refetchPending]);

  // ── Error handling ────────────────────────────────────────────────────────────

  useEffect(() => {
    const err = commitSendError || revealSendError;
    if (!err) return;

    const msg = parseContractError(err);

    if (revealSendError && isInvalidRevealError(msg)) {
      // Secret in localStorage doesn't match the on-chain commitment.
      // Clear the corrupt cache so recovery doesn't infinite-retry.
      clearPendingBet();
      setPendingCache(null);
      setCommitBlock(null);
      // Keep onChainCommitBlock so the expiry countdown still works
      resetReveal();
      revealFired.current = false;
      setErrorMsg("INVALID_REVEAL");
      setPhase("error");
      return;
    }

    setErrorMsg(msg);
    setPhase("error");
    if (commitSendError) resetCommit();
    if (revealSendError) { resetReveal(); revealFired.current = false; }
  }, [commitSendError, revealSendError, resetCommit, resetReveal]);

  // ── Actions ───────────────────────────────────────────────────────────────────

  const placeBet = useCallback(
    (choice: CoinSide, betAmountEth: string) => {
      if (!address) return;

      // Guard: never overwrite a valid cache — if there's already a committed
      // secret in localStorage, revealing with a new secret would cause InvalidReveal.
      const existing = loadPendingBet();
      if (existing) {
        setErrorMsg("You have a pending bet. Please reveal it first.");
        return;
      }

      setErrorMsg(null);
      setLastResult(null);
      setPhase("committing");

      const secretBytes = crypto.getRandomValues(new Uint8Array(32));
      const secret = ("0x" + Array.from(secretBytes)
        .map((b) => b.toString(16).padStart(2, "0")).join("")) as `0x${string}`;
      const betAmount  = parseEther(betAmountEth);
      const commitment = keccak256(encodePacked(["uint8", "bytes32", "address"], [choice, secret, address]));

      const cache: PendingBetCache = { secret, choice, amount: betAmountEth, playerAddress: address };
      savePendingBet(cache);
      setPendingCache(cache);

      writeCommit({
        address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
        functionName: "commitBet", args: [commitment, betAmount],
      });
    },
    [address, writeCommit]
  );

  const revealPendingBet = useCallback(
    (cache: PendingBetCache) => {
      if (!address) return;
      setPhase("revealing");
      writeReveal({
        address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
        functionName: "revealBet", args: [cache.choice, cache.secret],
      });
    },
    [address, writeReveal]
  );

  useEffect(() => { revealFnRef.current = revealPendingBet; }, [revealPendingBet]);

  const manualReveal = useCallback(() => {
    const cache = pendingCacheRef.current;
    if (!cache || revealSending) return;
    revealFired.current = true;
    revealPendingBet(cache);
  }, [revealPendingBet, revealSending]);

  const cancelExpiredBet = useCallback(() => {
    writeWithdraw({
      address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
      functionName: "cancelExpiredBet", args: [],
    });
    clearPendingBet();
    setPendingCache(null);
    setCommitBlock(null);
    setPhase("idle");
  }, [writeWithdraw]);

  const deposit = useCallback(
    (amountEth: string) => writeDeposit({
      address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
      functionName: "deposit", value: parseEther(amountEth),
    }),
    [writeDeposit]
  );

  const withdraw = useCallback(
    (amountWei: bigint) => writeWithdraw({
      address: CONTRACT_ADDRESS, abi: COIN_FLIP_ABI,
      functionName: "withdraw", args: [amountWei],
    }),
    [writeWithdraw]
  );

  const resetGame = useCallback(() => {
    setPhase("idle");
    setLastResult(null);
    setErrorMsg(null);
    clearPendingBet();
    setPendingCache(null);
    setCommitBlock(null);
    revealFired.current = false;
    resetCommit();
    resetReveal();
    // Don't clear onChainCommitBlock — expiry countdown should persist
  }, [resetCommit, resetReveal]);

  // ── Derived ───────────────────────────────────────────────────────────────────

  const isLoading =
    phase === "committing" || phase === "revealing" || phase === "commit_confirmed" ||
    commitSending || revealSending;

  return {
    phase, lastResult, errorMsg, isLoading,
    hasPendingBet:      !!hasPending,
    pendingCache,
    onChainCommitBlock,  // exposed for expiry countdown in UI
    playerBalance:   (playerBalance ?? 0n) as bigint,
    betHistory:      (betHistory ?? []) as readonly any[],
    contractInfo,
    commitSending, revealSending, depositSending, withdrawSending,
    commitTxHash, revealTxHash, depositTxHash, withdrawTxHash,
    depositConfirmed, withdrawConfirmed,
    placeBet, manualReveal, cancelExpiredBet, deposit, withdraw,
    resetGame, refetchBalance,
  };
}
