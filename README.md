# OPENHOUSE — Provably Fair Casino

**Live:** https://provably-eight.vercel.app  
**Contract:** https://sepolia.etherscan.io/address/0x9f70f36442baFc539f8d5e396525fC17BF852509#code  
**Network:** Ethereum Sepolia Testnet

## Tech Stack
- **Smart Contract:** Solidity, Hardhat, deployed on Sepolia
- **Frontend:** Next.js 14, TypeScript, Tailwind CSS
- **Web3:** wagmi v2, RainbowKit, viem
- **Deployment:** Vercel

---

## What works

- Wallet connect (MetaMask on Sepolia)
- Deposit ETH into casino smart contract
- Coin flip game with provably fair commit-reveal scheme
- Withdraw balance back to wallet
- **Paranoid Mode:** live panel showing secret, commitment hash, block hash, formula and result in real time during every bet
- **Bet history with on-chain proof** — every historical bet has a "Verify" button showing full cryptographic proof
- Contract verified on Etherscan — anyone can read the source code
- Dashboard with live stats: wallet balance, casino balance, win rate, P&L, house funds

## What doesn't work / known limitations

- Single game only (coin flip) — architecture supports adding more
- Reveal tx hash not always indexed immediately in bet history
- No Chainlink VRF — used commit-reveal instead, which is arguably better: no oracle dependency, fully on-chain, cheaper

## Why Ethereum over Solana

- Mature tooling: Hardhat, wagmi, RainbowKit
- Commit-reveal scheme is cleaner in Solidity
- Etherscan verification UX is superior for paranoid players — one click to read contract source
- Better documentation ecosystem for rapid development

## The hardest unknown

Commit-reveal timing bug: MetaMask simulates the reveal transaction in the same block as the commit. The contract checks `block.number > commitBlock` — which evaluates as `N > N = false` — so MetaMask shows "likely to fail". The transaction would actually succeed in the next block. Fix: implemented a block watcher using wagmi's `useBlockNumber` that waits until a new block is observed before sending the reveal. Took several iterations to figure out why it was happening.

## What I'd build next

- Multiple games: dice, roulette, blackjack
- Chainlink VRF as optional randomness source
- Leaderboard across players
- Mainnet deployment
- Native mobile app

## How I used AI

Built the entire project with Claude Code in ~8 hours with zero prior Solidity or blockchain development experience. Claude Code wrote all smart contract code, all React components, deployment scripts, and tests. My role was product decisions, UX direction, bug testing, and feedback loops. What worked well: architecture, boilerplate, debugging error messages. What required iteration: commit-reveal timing logic, UI polish, and edge cases in the game flow. The paranoid verification panel was my idea — Claude Code implemented it in one shot.
