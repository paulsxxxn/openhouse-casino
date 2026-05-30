/**
 * Simulates revealBet and cancelExpiredBet for every address with a pending
 * bet on Sepolia, then prints the exact revert reason.
 *
 * Uses Etherscan API for event fetching (bypasses Alchemy 10-block log limit).
 * Run: npx hardhat run scripts/debug-reveal.ts --network sepolia
 */
import { ethers } from "hardhat";
import * as https from "https";

const CONTRACT      = "0x9f70f36442baFc539f8d5e396525fC17BF852509";
const ETHERSCAN_KEY = process.env.ETHERSCAN_API_KEY || "";

// BetCommitted(address indexed player, bytes32 commitment, uint256 amount)
const BET_COMMITTED_TOPIC =
  ethers.id("BetCommitted(address,bytes32,uint256)");

const ABI = [
  "function pendingBets(address) view returns (bytes32 commitment, uint256 amount, uint256 commitBlock, bool resolved, bool won, uint8 choice, uint8 result, uint256 payout, uint256 timestamp)",
  "function revealBet(uint8 choice, bytes32 secret)",
  "function cancelExpiredBet()",
  "error NoPendingBet()",
  "error WaitForNextBlock()",
  "error BetExpired()",
  "error BetNotExpired()",
  "error InvalidReveal()",
  "error InsufficientHouseBalance()",
];

function httpsGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", (c) => (data += c));
      res.on("end", () => resolve(data));
    }).on("error", reject);
  });
}

async function fetchBetCommittedAddresses(): Promise<string[]> {
  // Etherscan V2 API (chainid=11155111 for Sepolia)
  const url =
    `https://api.etherscan.io/v2/api` +
    `?chainid=11155111` +
    `&module=logs&action=getLogs` +
    `&address=${CONTRACT}` +
    `&topic0=${BET_COMMITTED_TOPIC}` +
    `&fromBlock=0&toBlock=latest` +
    `&apikey=${ETHERSCAN_KEY}`;

  const raw  = await httpsGet(url);
  const json = JSON.parse(raw);

  if (json.status !== "1") {
    throw new Error(`Etherscan error: ${json.message} — ${json.result}`);
  }

  // Extract player addresses from indexed topic1 (padded 32-byte address)
  const addresses: string[] = json.result.map((log: any) =>
    ethers.getAddress("0x" + log.topics[1].slice(26))
  );

  // Deduplicate, most-recent last → reverse so most-recent first
  return [...new Set([...addresses].reverse())];
}

async function simulate(
  provider: ethers.JsonRpcProvider,
  iface: ethers.Interface,
  from: string,
  data: string,
  label: string
) {
  try {
    await provider.call({ to: CONTRACT, data, from });
    console.log(`  ${label}: ✅ would SUCCEED`);
  } catch (err: any) {
    const revertData: string | undefined =
      err?.data ?? err?.error?.data ?? err?.info?.error?.data;

    if (revertData && revertData !== "0x") {
      try {
        const parsed = iface.parseError(revertData);
        const isRoot = parsed.name !== "InvalidReveal";
        console.log(
          `  ${label}: ❌  ${parsed.name}` +
          (isRoot ? "  ← ROOT CAUSE" : "  (expected with dummy secret)")
        );
      } catch {
        console.log(`  ${label}: ❌  raw revert: ${revertData}`);
      }
    } else {
      const msg = String(err?.message ?? err);
      const known = [
        "NoPendingBet","WaitForNextBlock","BetExpired",
        "BetNotExpired","InvalidReveal","InsufficientHouseBalance",
      ];
      const found = known.find((e) => msg.includes(e));
      if (found) {
        const isRoot = found !== "InvalidReveal";
        console.log(`  ${label}: ❌  ${found}${isRoot ? "  ← ROOT CAUSE" : "  (expected)"}`);
      } else {
        console.log(`  ${label}: ❌  ${msg.slice(0, 150)}`);
      }
    }
  }
}

async function main() {
  const [signer]    = await ethers.getSigners();
  const provider    = signer.provider as ethers.JsonRpcProvider;
  const iface       = new ethers.Interface(ABI);
  const contract    = new ethers.Contract(CONTRACT, ABI, provider);
  const currentBlock = await provider.getBlockNumber();

  console.log(`\n🔍  revealBet / cancelExpiredBet debug — Sepolia`);
  console.log(`    Contract:      ${CONTRACT}`);
  console.log(`    Current block: ${currentBlock}\n`);

  let addresses: string[];
  try {
    addresses = await fetchBetCommittedAddresses();
    console.log(`    Fetched ${addresses.length} unique committers from Etherscan\n`);
  } catch (e) {
    console.error("Etherscan fetch failed:", e);
    return;
  }

  const ZERO = "0x" + "00".repeat(32);
  let foundPending = false;

  for (const player of addresses) {
    const bet = await contract.pendingBets(player);
    if (bet.commitment === ZERO) continue; // already resolved

    foundPending = true;
    const delta   = BigInt(currentBlock) - bet.commitBlock;
    const tooEarly = delta <= 0n;
    const expired  = delta > 255n;

    console.log(`━━━ Player: ${player}`);
    console.log(`    Bet:          ${ethers.formatEther(bet.amount)} ETH`);
    console.log(`    commitBlock:  ${bet.commitBlock}`);
    console.log(`    currentBlock: ${currentBlock}  (Δ ${delta} blocks)`);

    if (tooEarly)  console.log(`    ⚠️  Same block as commit — WaitForNextBlock`);
    else if (expired) console.log(`    ⚠️  EXPIRED (${delta} > 255 blocks) — only cancel works`);
    else           console.log(`    ✓  Timing OK — within reveal window`);

    // Simulate revealBet with dummy choice=0, secret=0x00…
    // A correct secret would pass InvalidReveal; all earlier checks fire first.
    const revealData = iface.encodeFunctionData("revealBet", [0n, ZERO]);
    const cancelData = iface.encodeFunctionData("cancelExpiredBet", []);

    await simulate(provider, iface, player, revealData, "revealBet(0, 0x00…) ");
    await simulate(provider, iface, player, cancelData, "cancelExpiredBet()  ");

    // Print commitment so user can cross-check localStorage
    console.log(`\n    On-chain commitment: ${bet.commitment}`);
    console.log();
  }

  if (!foundPending) {
    console.log("✅  No pending bets found — all resolved.");
    console.log("   If you see a pending bet in the UI, check that the correct");
    console.log("   wallet is connected (address mismatch clears the contract bet).");
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => { console.error(e); process.exit(1); });
