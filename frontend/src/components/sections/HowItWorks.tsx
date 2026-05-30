"use client";

import { motion } from "framer-motion";
import { Card } from "@/components/ui/Card";

const steps = [
  {
    n: "01",
    title: "You Generate a Secret",
    desc: "Your browser creates a cryptographically random 32-byte secret, hashes it with your choice and address. The commitment reveals nothing about your pick.",
    code: 'commitment = keccak256(choice + secret + yourAddress)',
    accent: "border-casino-gold/15 bg-casino-gold/[0.04]",
  },
  {
    n: "02",
    title: "Bet Locked On-Chain",
    desc: "The commitment — not your choice — is written to the contract with your wager. The house cannot see heads or tails at this point.",
    code: 'commitBet(commitment, betAmount)',
    accent: "border-white/8 bg-white/[0.02]",
  },
  {
    n: "03",
    title: "Block Is Sealed",
    desc: "The Ethereum validator seals the block. Its hash is now permanently fixed and cannot be changed by anyone — house or player.",
    code: 'blockHash = blockhash(commitBlock)',
    accent: "border-white/8 bg-white/[0.02]",
  },
  {
    n: "04",
    title: "Reveal. Result Calculated.",
    desc: "You reveal your secret. The contract verifies your commitment, then derives the outcome from blockhash + secret + RANDAO. Unmanipulable.",
    code: 'result = keccak256(blockHash + secret + RANDAO) % 2',
    accent: "border-casino-gold/15 bg-casino-gold/[0.04]",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="text-center mb-16">
          <motion.p
            initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}
            className="text-[11px] text-casino-gold/70 uppercase tracking-[0.2em] font-semibold mb-4"
          >
            Transparent by design
          </motion.p>
          <motion.h2
            initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="font-display text-3xl sm:text-4xl font-bold text-white mb-5"
          >
            In Plain Sight
          </motion.h2>
          <p className="text-white/40 max-w-xl mx-auto text-sm leading-relaxed">
            The commit-reveal scheme binds both parties before the outcome is known.
            Every result lives on Etherscan — check any bet, any time.
          </p>
        </div>

        {/* Steps */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <motion.div
              key={step.n}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
            >
              <Card className={`p-6 h-full flex flex-col gap-4 ${step.accent}`}>
                <div className="text-3xl font-bold font-display text-white/8">{step.n}</div>
                <h3 className="font-semibold text-white text-base leading-snug">{step.title}</h3>
                <p className="text-sm text-white/40 leading-relaxed flex-1">{step.desc}</p>
                <code className="block rounded-lg bg-black/30 px-3 py-2 text-[11px] text-casino-gold font-mono break-all border border-casino-gold/10">
                  {step.code}
                </code>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Bottom callout */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-10 rounded-2xl border border-casino-gold/15 bg-casino-gold/[0.04] p-8 text-center"
        >
          <h3 className="text-base font-semibold text-casino-gold mb-3 font-display">
            Why Neither Side Can Cheat
          </h3>
          <p className="text-white/40 max-w-3xl mx-auto text-sm leading-relaxed">
            The house cannot see your choice until after the block is sealed.
            You cannot change your choice after committing. The blockhash is immutable once final.
            Your secret makes the outcome unpredictable to the house.{" "}
            <strong className="text-white/70">Both parties are mathematically bound from the start.</strong>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
