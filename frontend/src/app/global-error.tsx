"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#0a0f1e" }}>
        <div style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "2rem",
          fontFamily: "system-ui, sans-serif",
        }}>
          <div style={{ maxWidth: 440, textAlign: "center" }}>
            <div style={{ fontSize: "3rem", marginBottom: "1.5rem" }}>🦊</div>

            <h1 style={{
              color: "#ffffff",
              fontSize: "1.5rem",
              fontWeight: 700,
              marginBottom: "0.75rem",
            }}>
              MetaMask not detected
            </h1>

            <p style={{
              color: "rgba(255,255,255,0.45)",
              fontSize: "0.9rem",
              lineHeight: 1.6,
              marginBottom: "2rem",
            }}>
              OPENHOUSE requires MetaMask to play. MetaMask is available for
              Chrome, Firefox, and Brave. Please install the extension and
              reload this page.
            </p>

            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
              <a
                href="https://metamask.io/download/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-block",
                  background: "linear-gradient(135deg, #c9a84c, #f5dc82)",
                  color: "#0a0f1e",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  padding: "0.75rem 1.5rem",
                  borderRadius: "0.6rem",
                  textDecoration: "none",
                }}
              >
                Install MetaMask →
              </a>
              <button
                onClick={reset}
                style={{
                  background: "rgba(255,255,255,0.06)",
                  color: "rgba(255,255,255,0.5)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontSize: "0.875rem",
                  padding: "0.75rem 1.5rem",
                  borderRadius: "0.6rem",
                  cursor: "pointer",
                }}
              >
                Try again
              </button>
            </div>

            <p style={{
              marginTop: "2.5rem",
              color: "rgba(255,255,255,0.15)",
              fontSize: "0.75rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}>
              OPENHOUSE — Every Bet. On-Chain.
            </p>
          </div>
        </div>
      </body>
    </html>
  );
}
