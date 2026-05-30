import { sepolia } from "wagmi/chains";

export const SUPPORTED_CHAIN = sepolia;
export const SUPPORTED_CHAIN_ID = sepolia.id; // 11155111

export const CONTRACT_ADDRESS = (process.env.NEXT_PUBLIC_CONTRACT_ADDRESS ||
  "0x0000000000000000000000000000000000000000") as `0x${string}`;

export const MIN_BET = BigInt("10000000000000000");  // 0.01 ETH
export const MAX_BET = BigInt("100000000000000000"); // 0.10 ETH

export const COIN_FLIP_ABI = [
  // ── Events ──────────────────────────────────────────────────────────────
  {
    type: "event",
    name: "Deposited",
    inputs: [
      { name: "player", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "Withdrawn",
    inputs: [
      { name: "player", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "BetCommitted",
    inputs: [
      { name: "player",     type: "address", indexed: true },
      { name: "commitment", type: "bytes32", indexed: false },
      { name: "amount",     type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "BetResolved",
    inputs: [
      { name: "player",    type: "address", indexed: true },
      { name: "choice",    type: "uint8",   indexed: false },
      { name: "result",    type: "uint8",   indexed: false },
      { name: "won",       type: "bool",    indexed: false },
      { name: "amount",    type: "uint256", indexed: false },
      { name: "payout",    type: "uint256", indexed: false },
      { name: "timestamp", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "BetRefunded",
    inputs: [
      { name: "player", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  {
    type: "event",
    name: "CasinoFunded",
    inputs: [
      { name: "funder", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
    ],
  },
  // ── Views ────────────────────────────────────────────────────────────────
  {
    type: "function",
    name: "balances",
    stateMutability: "view",
    inputs:  [{ name: "player", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "pendingBets",
    stateMutability: "view",
    inputs:  [{ name: "player", type: "address" }],
    outputs: [
      { name: "commitment",  type: "bytes32" },
      { name: "amount",      type: "uint256" },
      { name: "commitBlock", type: "uint256" },
      { name: "resolved",    type: "bool" },
      { name: "won",         type: "bool" },
      { name: "choice",      type: "uint8" },
      { name: "result",      type: "uint8" },
      { name: "payout",      type: "uint256" },
      { name: "timestamp",   type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "hasPendingBet",
    stateMutability: "view",
    inputs:  [{ name: "player", type: "address" }],
    outputs: [{ type: "bool" }],
  },
  {
    type: "function",
    name: "getBetHistory",
    stateMutability: "view",
    inputs:  [{ name: "player", type: "address" }],
    outputs: [
      {
        type: "tuple[]",
        components: [
          { name: "commitment",  type: "bytes32" },
          { name: "amount",      type: "uint256" },
          { name: "commitBlock", type: "uint256" },
          { name: "resolved",    type: "bool" },
          { name: "won",         type: "bool" },
          { name: "choice",      type: "uint8" },
          { name: "result",      type: "uint8" },
          { name: "payout",      type: "uint256" },
          { name: "timestamp",   type: "uint256" },
        ],
      },
    ],
  },
  {
    type: "function",
    name: "getContractInfo",
    stateMutability: "view",
    inputs:  [],
    outputs: [
      { name: "contractBalance", type: "uint256" },
      { name: "houseBalance",    type: "uint256" },
      { name: "minBet",          type: "uint256" },
      { name: "maxBet",          type: "uint256" },
    ],
  },
  {
    type: "function",
    name: "owner",
    stateMutability: "view",
    inputs:  [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "totalPlayerBalance",
    stateMutability: "view",
    inputs:  [],
    outputs: [{ type: "uint256" }],
  },
  // ── Writes ───────────────────────────────────────────────────────────────
  {
    type: "function",
    name: "deposit",
    stateMutability: "payable",
    inputs:  [],
    outputs: [],
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs:  [{ name: "amount", type: "uint256" }],
    outputs: [],
  },
  {
    type: "function",
    name: "commitBet",
    stateMutability: "nonpayable",
    inputs:  [
      { name: "commitment", type: "bytes32" },
      { name: "betAmount",  type: "uint256" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "revealBet",
    stateMutability: "nonpayable",
    inputs:  [
      { name: "choice",  type: "uint8" },
      { name: "secret",  type: "bytes32" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "cancelExpiredBet",
    stateMutability: "nonpayable",
    inputs:  [],
    outputs: [],
  },
  {
    type: "function",
    name: "fundCasino",
    stateMutability: "payable",
    inputs:  [],
    outputs: [],
  },
] as const;
