import { Header }          from "@/components/layout/Header";
import { Footer }          from "@/components/layout/Footer";
import { Hero }            from "@/components/sections/Hero";
import { HowItWorks }      from "@/components/sections/HowItWorks";
import { Dashboard }       from "@/components/wallet/Dashboard";
import { DepositWithdraw } from "@/components/wallet/DepositWithdraw";
import { CoinFlipGame }    from "@/components/game/CoinFlipGame";
import { BetHistory }      from "@/components/game/BetHistory";

export default function Home() {
  return (
    <div className="min-h-screen bg-casino-bg">
      <Header />

      <main>
        {/* Hero */}
        <Hero />

        {/* Dashboard stats */}
        <Dashboard />

        {/* Game + Deposit side by side */}
        <section id="game" className="py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2">
              {/* Left: Game */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">
                  Coin Flip <span className="text-casino-gold">·</span> Open House
                </h2>
                <CoinFlipGame />
              </div>

              {/* Right: Deposit / Withdraw */}
              <div>
                <h2 className="text-2xl font-bold text-white mb-6">
                  Your Funds
                </h2>
                <div className="max-w-lg">
                  <DepositWithdraw />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bet history */}
        <BetHistory />

        {/* How it works */}
        <HowItWorks />
      </main>

      <Footer />
    </div>
  );
}
