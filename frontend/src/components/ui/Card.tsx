import { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?:    "gold" | "blue" | "none";
  shimmer?: boolean;
}

export function Card({ className, glow = "none", shimmer, children, ...props }: CardProps) {
  return (
    <div
      className={cn(
        // Glassmorphism base
        "rounded-2xl glass",
        glow === "gold" && "border-casino-gold/25 glow-gold",
        glow === "blue" && "border-casino-purple/25 glow-blue",
        shimmer && "card-shimmer",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
