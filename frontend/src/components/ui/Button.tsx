"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "gold" | "purple" | "ghost" | "danger" | "outline";
  size?:    "sm" | "md" | "lg";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "purple", size = "md", loading, disabled, children, ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center gap-2 font-semibold rounded-xl " +
      "transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 " +
      "focus:ring-offset-casino-bg disabled:opacity-40 disabled:cursor-not-allowed select-none";

    const variants = {
      // Warm gold — primary action
      gold: [
        "bg-gradient-to-r from-casino-goldDim via-casino-gold to-casino-goldDim",
        "text-[#1a1000] font-bold tracking-wide",
        "hover:brightness-110 active:scale-95",
        "glow-gold-sm focus:ring-casino-gold",
        "bg-[length:200%_100%] hover:bg-right transition-[background-position,filter]",
      ].join(" "),

      // Deep blue — secondary action
      purple: [
        "bg-gradient-to-r from-casino-purpleDim to-casino-purple",
        "text-white/90",
        "hover:brightness-110 active:scale-95",
        "glow-blue focus:ring-casino-purple/60",
      ].join(" "),

      // Transparent ghost
      ghost:   "bg-white/5 text-white/70 hover:bg-white/10 hover:text-white border border-white/10 focus:ring-white/20",
      danger:  "bg-gradient-to-r from-red-800 to-red-600 text-white hover:brightness-110 focus:ring-red-500 active:scale-95",
      outline: "border border-casino-gold/40 text-casino-gold hover:bg-casino-gold/8 hover:border-casino-gold focus:ring-casino-gold/40",
    };

    const sizes = {
      sm: "px-3 py-1.5 text-xs",
      md: "px-5 py-2.5 text-sm",
      lg: "px-8 py-4 text-base",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={cn(base, variants[variant], sizes[size], className)}
        {...props}
      >
        {loading && (
          <span className="h-3.5 w-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
