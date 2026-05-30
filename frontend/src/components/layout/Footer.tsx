import { CONTRACT_ADDRESS } from "@/lib/contract";

export function Footer() {
  const contractUrl = `https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`;

  return (
    <footer className="border-t border-white/[0.06] bg-casino-bg py-12 mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center gap-4 text-center">

          <span className="text-lg font-bold tracking-[0.14em] text-gradient-gold font-display uppercase">
            OPENHOUSE
          </span>

          <p className="text-xs text-white/30 tracking-wider uppercase font-medium">
            Every bet. On-chain. In plain sight.
          </p>

          <p className="text-sm text-white/40 max-w-sm leading-relaxed">
            All bets resolved by smart contract with verifiable on-chain randomness.
            House edge 5%. Demo only — not real money.
          </p>

          <div className="flex flex-wrap justify-center gap-5 text-xs text-white/25">
            <a
              href={contractUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-casino-gold transition-colors duration-200"
            >
              View Contract on Etherscan ↗
            </a>
            <span>·</span>
            <span>Ethereum Sepolia Testnet</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
