"use client";

import { motion } from "framer-motion";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";

// Fixed particle positions — no Math.random, safe for SSR
const PARTICLES: Array<{
  left: string; top: string; size: number;
  dur: number; delay: number; color: "gold" | "blue";
}> = [
  { left: "6%",  top: "20%", size: 1.5, dur: 10, delay: 0,    color: "gold" },
  { left: "14%", top: "70%", size: 2,   dur: 14, delay: 2.2,  color: "blue" },
  { left: "20%", top: "38%", size: 1,   dur: 11, delay: 0.9,  color: "gold" },
  { left: "27%", top: "82%", size: 2.5, dur: 13, delay: 4.1,  color: "blue" },
  { left: "33%", top: "14%", size: 1,   dur: 9,  delay: 1.6,  color: "gold" },
  { left: "40%", top: "60%", size: 3,   dur: 16, delay: 3.5,  color: "blue" },
  { left: "46%", top: "28%", size: 1.5, dur: 10, delay: 0.4,  color: "gold" },
  { left: "53%", top: "76%", size: 1,   dur: 12, delay: 5.2,  color: "gold" },
  { left: "60%", top: "9%",  size: 2,   dur: 9,  delay: 2.0,  color: "blue" },
  { left: "67%", top: "52%", size: 1,   dur: 15, delay: 0.7,  color: "gold" },
  { left: "74%", top: "23%", size: 2.5, dur: 12, delay: 3.9,  color: "blue" },
  { left: "80%", top: "88%", size: 1.5, dur: 9,  delay: 2.6,  color: "gold" },
  { left: "86%", top: "44%", size: 1,   dur: 13, delay: 0.3,  color: "blue" },
  { left: "92%", top: "66%", size: 2,   dur: 10, delay: 4.7,  color: "gold" },
  { left: "97%", top: "16%", size: 1.5, dur: 11, delay: 1.2,  color: "blue" },
  { left: "9%",  top: "50%", size: 1,   dur: 17, delay: 3.1,  color: "blue" },
  { left: "49%", top: "91%", size: 2,   dur: 10, delay: 1.8,  color: "gold" },
  { left: "71%", top: "79%", size: 1,   dur: 14, delay: 2.8,  color: "blue" },
  { left: "36%", top: "5%",  size: 1.5, dur: 12, delay: 4.5,  color: "gold" },
  { left: "89%", top: "33%", size: 1,   dur: 15, delay: 0.6,  color: "gold" },
];

function scrollToGame() {
  const el = document.getElementById("game");
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 72, behavior: "smooth" });
}

export function Hero() {
  const { isConnected } = useAccount();

  return (
    <section className="relative overflow-hidden py-24 sm:py-36">

      {/* ── Background ──────────────────────────────────────────── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Gradient orbs */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-[600px] w-[600px] rounded-full bg-casino-purple/12 blur-[140px]" />
        <div className="absolute top-16 right-0   h-[350px] w-[350px] rounded-full bg-casino-gold/6  blur-[110px]" />
        <div className="absolute bottom-0 left-0  h-[300px] w-[300px] rounded-full bg-casino-purple/8 blur-[90px]"  />

        {/* Subtle grid */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.12) 1px,transparent 1px)," +
              "linear-gradient(90deg,rgba(255,255,255,0.12) 1px,transparent 1px)",
            backgroundSize: "72px 72px",
          }}
        />

        {/* Floating particles */}
        {PARTICLES.map((p, i) => (
          <div key={i} className="absolute rounded-full particle-float"
            style={{
              left: p.left, top: p.top,
              width: p.size, height: p.size,
              background: p.color === "gold"
                ? "rgba(201,168,76,0.65)" : "rgba(42,64,128,0.55)",
              boxShadow: p.color === "gold"
                ? `0 0 ${p.size * 4}px rgba(201,168,76,0.45)`
                : `0 0 ${p.size * 4}px rgba(42,64,128,0.40)`,
              animationDuration: `${p.dur}s`,
              animationDelay:    `${p.delay}s`,
            }}
          />
        ))}
      </div>

      {/* ── Content ─────────────────────────────────────────────── */}
      <div className="relative mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">

        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 inline-flex"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-casino-gold/25 bg-casino-gold/8 px-4 py-1.5 text-[11px] font-semibold tracking-wider text-casino-gold uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-casino-gold animate-pulse" />
            Live on Ethereum Sepolia
          </span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.1 }}
          className="font-display text-5xl sm:text-7xl font-bold tracking-tight leading-[1.05]"
        >
          <span className="text-gradient-gold">OPENHOUSE</span>
        </motion.h1>

        {/* Tagline */}
        <motion.p
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mt-5 text-lg sm:text-xl text-white/50 tracking-wide font-light"
        >
          Every bet. On-chain. In plain sight.
        </motion.p>

        {/* Sub-copy */}
        <motion.p
          initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.28 }}
          className="mt-4 text-sm sm:text-base text-white/35 max-w-xl mx-auto leading-relaxed"
        >
          Coin flip resolved by a commit-reveal smart contract.
          No hidden RNG. Every result independently verifiable on Etherscan.
        </motion.p>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.36 }}
          className="mt-10 flex flex-wrap justify-center gap-8 sm:gap-12"
        >
          {[
            { label: "Payout",     value: "1.9×"      },
            { label: "House edge", value: "5%"         },
            { label: "Min bet",    value: "0.01 ETH"  },
            { label: "Max bet",    value: "0.10 ETH"  },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <div className="text-xl sm:text-2xl font-bold text-casino-gold font-display">{value}</div>
              <div className="text-[10px] text-white/30 mt-1 uppercase tracking-widest">{label}</div>
            </div>
          ))}
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.44 }}
          className="mt-12 flex flex-col items-center gap-3"
        >
          {!isConnected ? (
            <>
              <ConnectButton label="Connect Wallet to Play" />
              <p className="text-xs text-white/25">Requires MetaMask on Sepolia testnet</p>
            </>
          ) : (
            <button onClick={scrollToGame}
              className="inline-flex items-center gap-2 text-sm text-casino-gold/70 hover:text-casino-gold font-medium tracking-wide transition-colors duration-200">
              Open the table
              <motion.span
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}>
                ↓
              </motion.span>
            </button>
          )}
        </motion.div>
      </div>
    </section>
  );
}
