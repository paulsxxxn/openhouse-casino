import type { Metadata, Viewport } from "next";
import { Playfair_Display } from "next/font/google";
import { Providers } from "./providers";
import { WalletErrorBoundary } from "@/components/WalletErrorBoundary";
import "./globals.css";

const playfair = Playfair_Display({
  subsets:  ["latin"],
  variable: "--font-display",
  weight:   ["400", "600", "700", "900"],
  display:  "swap",
});

export const metadata: Metadata = {
  title:       "OPENHOUSE — Every Bet. On-Chain.",
  description: "On-chain coin flip casino. Every bet verifiable on Etherscan. Commit-reveal provable fairness on Ethereum Sepolia.",
  keywords:    ["casino", "blockchain", "ethereum", "openhouse", "on-chain", "defi"],
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0f1e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={playfair.variable} suppressHydrationWarning>
      <body>
        <WalletErrorBoundary>
          <Providers>{children}</Providers>
        </WalletErrorBoundary>
      </body>
    </html>
  );
}
