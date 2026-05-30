import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying CoinFlip with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

  // Deploy with initial house funding (0.5 ETH for Sepolia demo)
  const CoinFlip = await ethers.getContractFactory("CoinFlip");
  const fundAmount = ethers.parseEther("0.03");
  const coinFlip = await CoinFlip.deploy({ value: fundAmount });
  await coinFlip.waitForDeployment();

  const address = await coinFlip.getAddress();
  console.log("\n✅ CoinFlip deployed to:", address);
  console.log("   Funded with:", ethers.formatEther(fundAmount), "ETH");
  console.log("\nAdd to frontend .env.local:");
  console.log(`NEXT_PUBLIC_CONTRACT_ADDRESS=${address}`);
  console.log("\nVerify on Etherscan:");
  console.log(`npx hardhat verify --network sepolia ${address}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
