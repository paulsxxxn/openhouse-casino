# OPENHOUSE — Provably Fair Casino

**Live:** https://provably-eight.vercel.app  
**Contract:** https://sepolia.etherscan.io/address/0x9f70f36442baFc539f8d5e396525fC17BF852509#code  
**Network:** Ethereum Sepolia Testnet

## What is this?
A provably fair coin flip casino built on Ethereum. Every bet is verifiable on-chain — no hidden RNG, no trusted party, pure mathematics.

## How to play
1. Install MetaMask and switch to Sepolia testnet
2. Get free Sepolia ETH at https://cloud.google.com/application/web3/faucet/ethereum/sepolia
3. Connect wallet → Deposit → Flip → Withdraw

## Why it's fair: Commit-Reveal Scheme
The casino cannot cheat because it never knows your choice before the block is sealed:

1. **You commit** — your browser generates a random secret, hashes it with your choice. Only the hash goes on-chain.
2. **Block seals** — Ethereum validator seals the block. Its hash is now immutable.
3. **You reveal** — you send your original choice + secret. Contract verifies the commitment, then computes: `result = keccak256(blockHash + secret + RANDAO) % 2`
4. **Anyone can verify** — every input is public on Etherscan.

## House Edge
**5%** — pays 1.9x on win. Min bet: 0.01 ETH. Max bet: 0.1 ETH.

## Tech Stack
- **Smart Contract:** Solidity, Hardhat, deployed on Sepolia
- **Frontend:** Next.js 14, TypeScript, Tailwind CSS
- **Web3:** wagmi v2, RainbowKit, viem
- **Deployment:** Vercel

## Verify Any Bet Yourself
1. Go to Etherscan contract: https://sepolia.etherscan.io/address/0x9f70f36442baFc539f8d5e396525fC17BF852509
2. Click "Events" tab
3. Find your bet by wallet address
4. Check commitBet and revealBet events — all inputs are public

## Built with
Claude Code (Anthropic) — AI-assisted development from zero to deployed in 48 hours.
