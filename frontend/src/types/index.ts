export type CoinSide = 0 | 1; // 0 = heads, 1 = tails

export type GamePhase =
  | "idle"
  | "committing"
  | "commit_confirmed"
  | "revealing"
  | "result"
  | "error";

export interface BetRecord {
  commitment:   `0x${string}`;
  amount:       bigint;
  commitBlock:  bigint;
  resolved:     boolean;
  won:          boolean;
  choice:       number;
  result:       number;
  payout:       bigint;
  timestamp:    bigint;
}

export interface BetResult {
  won:      boolean;
  choice:   CoinSide;
  result:   CoinSide;
  amount:   bigint;
  payout:   bigint;
}

export interface PendingBetCache {
  secret:         `0x${string}`;
  choice:         CoinSide;
  amount:         string;
  commitBlock?:   string; // BigInt as string
  playerAddress?: string; // detect wallet-switch mismatch
}

export type ErrorKind = "invalid_reveal" | "generic";
