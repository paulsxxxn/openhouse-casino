"use client";

import { ReactNode, useState } from "react";
import { RainbowKitProvider, darkTheme, connectorsForWallets } from "@rainbow-me/rainbowkit";
import { metaMaskWallet } from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http, WagmiProvider } from "wagmi";
import { sepolia } from "wagmi/chains";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@rainbow-me/rainbowkit/styles.css";

const connectors = connectorsForWallets(
  [{ groupName: "Supported", wallets: [metaMaskWallet] }],
  {
    appName:   "OPENHOUSE Casino",
    projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo",
  }
);

const config = createConfig({
  connectors,
  chains:     [sepolia],
  transports: { [sepolia.id]: http() },
  ssr:        true,
});

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={darkTheme({
            accentColor:          "#7c3aed",
            accentColorForeground:"white",
            borderRadius:         "medium",
            fontStack:            "system",
            overlayBlur:          "small",
          })}
          coolMode
        >
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
