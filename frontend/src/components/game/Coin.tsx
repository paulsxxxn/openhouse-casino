"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { playCoinSpin, playWin, playLose } from "@/lib/sounds";
import type { GamePhase } from "@/types";

interface CoinProps {
  phase:  GamePhase;
  result: number | null;
  choice: number | null;
}

function hexPts(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
}

function CoinFace({ side }: { side: 0 | 1 }) {
  const isHeads = side === 0;
  const p = isHeads ? "h" : "t";

  return (
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <defs>
        {/* Main gold field gradient */}
        <radialGradient id={`gB-${p}`} cx="36%" cy="30%" r="76%">
          <stop offset="0%"   stopColor="#f7e090"/>
          <stop offset="30%"  stopColor="#ddb040"/>
          <stop offset="68%"  stopColor="#b88428"/>
          <stop offset="100%" stopColor="#6b4510"/>
        </radialGradient>
        {/* Outer rim gradient */}
        <radialGradient id={`gR-${p}`} cx="28%" cy="22%" r="84%">
          <stop offset="0%"   stopColor="#edcc60"/>
          <stop offset="48%"  stopColor="#c9a030"/>
          <stop offset="100%" stopColor="#4a3010"/>
        </radialGradient>
        {/* Specular highlight */}
        <radialGradient id={`gS-${p}`} cx="28%" cy="18%" r="52%">
          <stop offset="0%"   stopColor="rgba(255,255,255,0.44)"/>
          <stop offset="55%"  stopColor="rgba(255,255,255,0.1)"/>
          <stop offset="100%" stopColor="rgba(255,255,255,0)"/>
        </radialGradient>
        {/* Bottom depth shadow */}
        <radialGradient id={`gD-${p}`} cx="70%" cy="80%" r="58%">
          <stop offset="0%"   stopColor="rgba(0,0,0,0.28)"/>
          <stop offset="100%" stopColor="rgba(0,0,0,0)"/>
        </radialGradient>
        {/* Full-circle text path at r=76 from center (100,100) */}
        <path id={`tc-${p}`}
          d="M24,100 A76,76 0 1,1 176,100 A76,76 0 1,1 24,100"
        />
      </defs>

      {/* Outer rim */}
      <circle cx="100" cy="100" r="98" fill={`url(#gR-${p})`}/>
      {/* Milled edge */}
      <circle cx="100" cy="100" r="93.5" fill="none"
        stroke="#3d2000" strokeWidth="0.9" strokeDasharray="2.5,2" opacity="0.45"/>
      {/* Main field */}
      <circle cx="100" cy="100" r="85" fill={`url(#gB-${p})`}/>
      {/* Field border rings */}
      <circle cx="100" cy="100" r="85"   fill="none" stroke="rgba(255,224,90,0.38)" strokeWidth="1.1"/>
      <circle cx="100" cy="100" r="83.5" fill="none" stroke="rgba(61,32,0,0.22)"    strokeWidth="0.6"/>
      {/* Depth shadow overlay */}
      <circle cx="100" cy="100" r="85" fill={`url(#gD-${p})`}/>

      {isHeads ? (
        <g>
          {/* ── HEADS: House emblem ─────────────────────────────────────── */}
          <g transform="translate(100,106)">
            {/* Emboss shadow — offset bottom-right */}
            <g transform="translate(1.5,2)" opacity="0.38">
              <rect x="11" y="-50" width="8" height="38" rx="1" fill="#180700"/>
              <polygon points="0,-36 -28,-8 28,-8" fill="#180700"/>
              <rect x="-24" y="-8" width="48" height="36" rx="2" fill="#180700"/>
            </g>
            {/* Emboss light — offset top-left */}
            <g transform="translate(-1,-1)" opacity="0.18">
              <polygon points="0,-36 -28,-8 28,-8" fill="#ffe8a0"/>
              <rect x="-24" y="-8" width="48" height="36" rx="2" fill="#ffe8a0"/>
            </g>
            {/* Chimney shaft — drawn before roof so roof masks the buried base */}
            <rect x="11" y="-50" width="8" height="38" rx="1" fill="#4a2800"/>
            {/* Chimney cap — wider than shaft, sits above roof peak */}
            <rect x="9"  y="-52" width="12" height="5" rx="1" fill="#3a2000"/>
            {/* Roof */}
            <polygon points="0,-36 -28,-8 28,-8" fill="#4a2800"/>
            <line x1="-28" y1="-8" x2="0" y2="-36"
              stroke="rgba(248,220,100,0.3)" strokeWidth="0.9"/>
            {/* Walls */}
            <rect x="-24" y="-8" width="48" height="36" rx="2" fill="#3d2000"/>
            {/* Door */}
            <rect x="-8" y="10" width="16" height="18" rx="2"
              fill="#c9a84c" fillOpacity="0.62"/>
            <circle cx="6" cy="20" r="1.5" fill="#3d2000" opacity="0.65"/>
            {/* Left window */}
            <rect x="-22" y="-1" width="12" height="10" rx="1.5"
              fill="#c9a84c" fillOpacity="0.58"/>
            <line x1="-16" y1="-1" x2="-16" y2="9" stroke="#3d2000" strokeWidth="0.9" opacity="0.5"/>
            <line x1="-22" y1="4"  x2="-10" y2="4" stroke="#3d2000" strokeWidth="0.9" opacity="0.5"/>
            {/* Right window */}
            <rect x="10" y="-1" width="12" height="10" rx="1.5"
              fill="#c9a84c" fillOpacity="0.58"/>
            <line x1="16" y1="-1" x2="16" y2="9" stroke="#3d2000" strokeWidth="0.9" opacity="0.5"/>
            <line x1="10" y1="4"  x2="22" y2="4" stroke="#3d2000" strokeWidth="0.9" opacity="0.5"/>
          </g>
          {/* Rim text */}
          <text fill="#3d2000" fontFamily="Georgia, serif"
            fontSize="11.5" fontWeight="bold" letterSpacing="8">
            <textPath href={`#tc-${p}`} startOffset="1%">
              {"OPENHOUSE · OPENHOUSE · "}
            </textPath>
          </text>
        </g>
      ) : (
        <g>
          {/* ── TAILS: Hex/chain pattern ────────────────────────────────── */}
          <g transform="translate(100,100)">
            {([[0,0],[0,-22],[19,-11],[19,11],[0,22],[-19,11],[-19,-11]] as [number,number][])
              .map(([cx, cy], i) => (
              <g key={i}>
                {/* Emboss shadow */}
                <path d={hexPts(cx + 1.2, cy + 1.6, 9.8)}
                  fill="#180700" opacity="0.27"/>
                {/* Hex fill */}
                <path d={hexPts(cx, cy, 9.8)}
                  fill="#3d2000" opacity="0.52"/>
                {/* Hex border */}
                <path d={hexPts(cx, cy, 9.8)} fill="none"
                  stroke="rgba(248,210,90,0.42)" strokeWidth="0.9"/>
                {/* Inner detail on center hex */}
                {i === 0 && (
                  <path d={hexPts(cx, cy, 5)} fill="none"
                    stroke="rgba(248,210,90,0.3)" strokeWidth="0.7"/>
                )}
              </g>
            ))}
          </g>
          {/* Rim text */}
          <text fill="#3d2000" fontFamily="Georgia, serif"
            fontSize="11.5" fontWeight="bold" letterSpacing="9.5">
            <textPath href={`#tc-${p}`} startOffset="1%">
              {"EST. 2025 · EST. 2025 · EST. 2025 · "}
            </textPath>
          </text>
        </g>
      )}

      {/* Specular highlight overlay */}
      <circle cx="100" cy="100" r="98" fill={`url(#gS-${p})`}/>
      {/* Bottom edge vignette */}
      <path d="M8,100 a92,92 0 0,0 184,0" fill="none"
        stroke="rgba(0,0,0,0.18)" strokeWidth="9" opacity="0.25"/>
    </svg>
  );
}

function SpinningCoin() {
  return (
    <motion.div
      className="absolute inset-0"
      animate={{
        scaleX: [1,.65,0,-.65,-1,-.65,0,.65,1,.65,0,-.65,-1,-.65,0,.65,1],
        y:      [0,-5,-9,-5,0,5,8,5,0,-4,-7,-4,0,4,7,4,0],
      }}
      transition={{
        duration: 1.7,
        repeat: Infinity,
        ease: "easeInOut",
        times: [0,.063,.125,.188,.25,.313,.375,.438,.5,.563,.625,.688,.75,.813,.875,.938,1],
      }}
    >
      <svg viewBox="0 0 200 200" className="w-full h-full">
        <defs>
          <radialGradient id="gSpB" cx="36%" cy="30%" r="76%">
            <stop offset="0%"   stopColor="#f7e090"/>
            <stop offset="32%"  stopColor="#ddb040"/>
            <stop offset="70%"  stopColor="#b88428"/>
            <stop offset="100%" stopColor="#6b4510"/>
          </radialGradient>
          <radialGradient id="gSpS" cx="20%" cy="14%" r="55%">
            <stop offset="0%"   stopColor="rgba(255,255,255,0.52)"/>
            <stop offset="55%"  stopColor="rgba(255,255,255,0.12)"/>
            <stop offset="100%" stopColor="rgba(255,255,255,0)"/>
          </radialGradient>
        </defs>
        <circle cx="100" cy="100" r="98" fill="#c9a030"/>
        <circle cx="100" cy="100" r="93.5" fill="none"
          stroke="#3d2000" strokeWidth="0.9" strokeDasharray="2.5,2" opacity="0.45"/>
        <circle cx="100" cy="100" r="85" fill="url(#gSpB)"/>
        <circle cx="100" cy="100" r="85" fill="none"
          stroke="rgba(255,224,90,0.38)" strokeWidth="1.1"/>
        <circle cx="100" cy="100" r="98" fill="url(#gSpS)"/>
      </svg>
    </motion.div>
  );
}

export function Coin({ phase, result, choice }: CoinProps) {
  const isSpinning = phase === "committing" || phase === "revealing" || phase === "commit_confirmed";
  const isResult   = phase === "result" && result !== null;
  const isWon      = isResult && choice === result;
  const idleFace   = (choice ?? 0) as 0 | 1;
  const resultFace = (result ?? 0) as 0 | 1;

  const prevPhase = useRef<GamePhase>("idle");
  useEffect(() => {
    const wasIdle = prevPhase.current === "idle" || prevPhase.current === "result" || prevPhase.current === "error";
    if (isSpinning && wasIdle) playCoinSpin();
    if (isResult && prevPhase.current !== "result") isWon ? playWin() : playLose();
    prevPhase.current = phase;
  }, [phase, isSpinning, isResult, isWon]);

  return (
    <div className="relative flex flex-col items-center">
      {/* Ambient glow plate */}
      <div className={cn(
        "absolute top-0 w-56 h-56 rounded-full blur-3xl transition-all duration-700 pointer-events-none -z-10",
        isSpinning           && "bg-casino-gold/20",
        isResult && isWon    && "bg-emerald-500/25",
        isResult && !isWon   && "bg-red-500/15",
        !isSpinning && !isResult && "bg-casino-gold/10",
      )} />

      {/* Fixed-size coin container */}
      <div className="relative w-40 h-40 sm:w-48 sm:h-48">
        <AnimatePresence mode="wait">
          {isSpinning ? (
            <motion.div key="spin-wrap" className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.85, transition: { duration: 0.15 } }}
              transition={{ duration: 0.2 }}>
              <SpinningCoin />
            </motion.div>
          ) : isResult ? (
            <motion.div key={`result-${resultFace}`} className="absolute inset-0"
              initial={{ scaleX: 0, opacity: 0, y: -8 }}
              animate={{ scaleX: 1, opacity: 1, y: 0 }}
              exit={{ scaleX: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 340, damping: 18, delay: 0.04 }}>
              <CoinFace side={resultFace} />
            </motion.div>
          ) : (
            <motion.div key={`idle-${idleFace}`} className="absolute inset-0"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              exit={{ scaleX: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}>
              <CoinFace side={idleFace} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result ring */}
        {isResult && (
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1.08, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.18 }}
            className={cn(
              "absolute -inset-3 rounded-full border-2 pointer-events-none",
              isWon ? "border-emerald-400/50 glow-green" : "border-red-400/25"
            )}
          />
        )}
      </div>

      {/* Status text */}
      <div className="mt-5 h-14 flex flex-col items-center justify-start">
        <AnimatePresence mode="wait">
          {isSpinning && (
            <motion.div key="spin-label"
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className="text-center">
              <p className="text-sm text-white/40">
                {phase === "committing"       && "Committing to blockchain…"}
                {phase === "commit_confirmed" && "Waiting for next block…"}
                {phase === "revealing"        && "Resolving on-chain…"}
              </p>
              <div className="flex justify-center gap-1.5 mt-2.5">
                {[0,1,2].map((i) => (
                  <motion.div key={i} className="w-1 h-1 rounded-full bg-casino-gold/50"
                    animate={{ opacity: [0.3,1,0.3], scale: [0.8,1.3,0.8] }}
                    transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.22 }} />
                ))}
              </div>
            </motion.div>
          )}

          {!isSpinning && !isResult && phase !== "error" && (
            <motion.p key="idle-label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="text-sm text-white/30">
              {idleFace === 0 ? "Heads selected" : "Tails selected"}
            </motion.p>
          )}

          {isResult && (
            <motion.div key="result-label"
              initial={{ opacity: 0, scale: 0.85, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.28, type: "spring", stiffness: 280, damping: 22 }}
              className="text-center">
              <p className={cn("text-2xl font-bold font-display", isWon ? "text-emerald-400" : "text-red-400")}>
                {isWon ? "You Won" : "You Lost"}
              </p>
              <p className="text-xs text-white/30 mt-1">
                {result === 0 ? "Heads" : "Tails"}
              </p>
            </motion.div>
          )}

          {phase === "error" && (
            <motion.p key="error-label" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-sm text-red-400/80">
              Transaction failed
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
