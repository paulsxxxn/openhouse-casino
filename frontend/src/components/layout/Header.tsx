"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import { cn } from "@/lib/utils";

const HEADER_H = 72;

function smoothScrollTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - HEADER_H, behavior: "smooth" });
}

// Elegant open-house / door SVG mark
function HouseMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"
         className={className} aria-hidden>
      <path d="M2 8.5 L10 2 L18 8.5 V18 H2 V8.5Z"
            stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
      <path d="M7 18 V12.5 H13 V18"
            stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/>
    </svg>
  );
}

function WalletToast({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.2, ease: "easeOut" }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100]"
    >
      <div className="glass-strong flex items-center gap-3 rounded-2xl px-5 py-3.5 shadow-2xl shadow-black/50">
        <span className="text-casino-gold text-base">⌂</span>
        <p className="text-sm font-medium text-white">Connect your wallet to continue</p>
        <button onClick={onClose} className="ml-2 text-white/30 hover:text-white transition-colors text-lg leading-none">×</button>
      </div>
    </motion.div>
  );
}

const NAV = [
  { label: "Play",        id: "game",    requireWallet: false },
  { label: "Deposit",     id: "deposit", requireWallet: true  },
  { label: "History",     id: "history", requireWallet: true  },
  { label: "How it works",id: "how",     requireWallet: false },
];

export function Header() {
  const { isConnected } = useAccount();
  const [showToast, setShowToast] = useState(false);

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, item: typeof NAV[0]) {
    e.preventDefault();
    if (item.requireWallet && !isConnected) {
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
      return;
    }
    smoothScrollTo(item.id);
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-casino-bg/75 backdrop-blur-2xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">

            {/* Logo */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="flex items-center gap-2.5 focus:outline-none group"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-casino-gold/30 bg-casino-gold/10 group-hover:bg-casino-gold/15 transition-colors">
                <HouseMark className="w-4 h-4 text-casino-gold" />
              </div>
              <span className="text-[15px] font-bold tracking-[0.12em] text-white/90 font-display uppercase">
                OPENHOUSE
              </span>
            </button>

            {/* Nav */}
            <nav className="hidden md:flex items-center gap-7 text-sm">
              {NAV.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleNavClick(e, item)}
                  className={cn(
                    "text-white/50 hover:text-casino-gold transition-colors duration-200 font-medium",
                    item.requireWallet && !isConnected && "opacity-40 pointer-events-auto cursor-default"
                  )}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Right */}
            <div className="flex items-center gap-3">
              {isConnected && (
                <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400/80 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Sepolia
                </span>
              )}
              <ConnectButton accountStatus="avatar" chainStatus="icon" showBalance={false} />
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {showToast && <WalletToast onClose={() => setShowToast(false)} />}
      </AnimatePresence>
    </>
  );
}
