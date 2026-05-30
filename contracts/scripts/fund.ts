import { ethers } from "hardhat";

async function main() {
  const CONTRACT = "0x9f70f36442baFc539f8d5e396525fC17BF852509";
  const AMOUNT   = ethers.parseEther(process.env.FUND_AMOUNT || "0.015");

  const [owner] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(owner.address);

  console.log("Deployer:", owner.address);
  console.log("Balance: ", ethers.formatEther(balance), "ETH");
  console.log("Funding: ", ethers.formatEther(AMOUNT), "ETH →", CONTRACT);

  const abi = ["function fundCasino() external payable"];
  const contract = new ethers.Contract(CONTRACT, abi, owner);
  const tx = await contract.fundCasino({ value: AMOUNT });
  console.log("TX:", tx.hash);
  await tx.wait();
  console.log("✅ Done. Contract balance:", ethers.formatEther(await ethers.provider.getBalance(CONTRACT)), "ETH");
}

main().catch((e) => { console.error(e); process.exit(1); });
