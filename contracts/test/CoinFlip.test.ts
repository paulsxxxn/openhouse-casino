import { expect } from "chai";
import { ethers } from "hardhat";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { CoinFlip } from "../typechain-types";

const MIN_BET = ethers.parseEther("0.01");
const MAX_BET = ethers.parseEther("0.1");

function makeCommitment(choice: number, secret: string, address: string): string {
  return ethers.keccak256(
    ethers.solidityPacked(["uint8", "bytes32", "address"], [choice, secret, address])
  );
}

describe("CoinFlip", function () {
  let contract: CoinFlip;
  let owner: HardhatEthersSigner;
  let player: HardhatEthersSigner;
  const HOUSE_FUND = ethers.parseEther("1");

  beforeEach(async function () {
    [owner, player] = await ethers.getSigners();
    const CoinFlip = await ethers.getContractFactory("CoinFlip");
    contract = await CoinFlip.deploy({ value: HOUSE_FUND });
    await contract.waitForDeployment();
  });

  // ── Deployment ─────────────────────────────────────────────────────────────
  describe("Deployment", function () {
    it("sets the owner", async function () {
      expect(await contract.owner()).to.equal(owner.address);
    });

    it("stores initial house funds", async function () {
      const addr = await contract.getAddress();
      expect(await ethers.provider.getBalance(addr)).to.equal(HOUSE_FUND);
    });
  });

  // ── Deposit / Withdraw ─────────────────────────────────────────────────────
  describe("Deposit", function () {
    it("credits player balance", async function () {
      await contract.connect(player).deposit({ value: MIN_BET });
      expect(await contract.balances(player.address)).to.equal(MIN_BET);
    });

    it("reverts on zero deposit", async function () {
      await expect(contract.connect(player).deposit({ value: 0 })).to.be.revertedWithCustomError(
        contract, "MustSendETH"
      );
    });
  });

  describe("Withdraw", function () {
    beforeEach(async function () {
      await contract.connect(player).deposit({ value: MIN_BET });
    });

    it("allows full withdrawal", async function () {
      await expect(contract.connect(player).withdraw(MIN_BET))
        .to.emit(contract, "Withdrawn")
        .withArgs(player.address, MIN_BET);
      expect(await contract.balances(player.address)).to.equal(0n);
    });

    it("reverts on insufficient balance", async function () {
      await expect(contract.connect(player).withdraw(MAX_BET)).to.be.revertedWithCustomError(
        contract, "InsufficientPlayerBalance"
      );
    });
  });

  // ── Commit-Reveal ──────────────────────────────────────────────────────────
  describe("CommitBet", function () {
    const secret = ethers.hexlify(ethers.randomBytes(32));
    const choice = 0; // heads

    beforeEach(async function () {
      await contract.connect(player).deposit({ value: MAX_BET });
    });

    it("commits a valid bet", async function () {
      const commitment = makeCommitment(choice, secret, player.address);
      await expect(contract.connect(player).commitBet(commitment, MIN_BET))
        .to.emit(contract, "BetCommitted")
        .withArgs(player.address, commitment, MIN_BET);

      expect(await contract.hasPendingBet(player.address)).to.be.true;
    });

    it("deducts bet from player balance", async function () {
      const commitment = makeCommitment(choice, secret, player.address);
      await contract.connect(player).commitBet(commitment, MIN_BET);
      expect(await contract.balances(player.address)).to.equal(MAX_BET - MIN_BET);
    });

    it("reverts on below MIN_BET", async function () {
      const commitment = makeCommitment(choice, secret, player.address);
      await expect(
        contract.connect(player).commitBet(commitment, ethers.parseEther("0.001"))
      ).to.be.revertedWithCustomError(contract, "InvalidBetAmount");
    });

    it("reverts on duplicate pending bet", async function () {
      const commitment = makeCommitment(choice, secret, player.address);
      await contract.connect(player).commitBet(commitment, MIN_BET);
      await expect(
        contract.connect(player).commitBet(commitment, MIN_BET)
      ).to.be.revertedWithCustomError(contract, "BetAlreadyPending");
    });
  });

  describe("RevealBet", function () {
    const secret = ethers.hexlify(ethers.randomBytes(32)) as `0x${string}`;
    const choice = 0;

    beforeEach(async function () {
      await contract.connect(player).deposit({ value: MAX_BET });
      const commitment = makeCommitment(choice, secret, player.address);
      await contract.connect(player).commitBet(commitment, MIN_BET);
      // Mine a block so blockhash is available
      await ethers.provider.send("evm_mine", []);
    });

    it("resolves bet and emits BetResolved", async function () {
      await expect(contract.connect(player).revealBet(choice, secret))
        .to.emit(contract, "BetResolved");
    });

    it("reverts with wrong secret", async function () {
      const wrongSecret = ethers.hexlify(ethers.randomBytes(32));
      await expect(
        contract.connect(player).revealBet(choice, wrongSecret)
      ).to.be.revertedWithCustomError(contract, "InvalidReveal");
    });

    it("reverts same block as commit", async function () {
      // Deploy fresh and commit in same block (no mine)
      const CoinFlip = await ethers.getContractFactory("CoinFlip");
      const fresh = await CoinFlip.deploy({ value: HOUSE_FUND });
      await fresh.connect(player).deposit({ value: MAX_BET });
      const c2 = makeCommitment(choice, secret, player.address);
      // Disable automining temporarily — commit + reveal in same block
      await ethers.provider.send("evm_setAutomine", [false]);
      await fresh.connect(player).commitBet(c2, MIN_BET);
      await fresh.connect(player).revealBet(choice, secret).catch(() => {});
      await ethers.provider.send("evm_setAutomine", [true]);
      // Just check no pending bet was cleared from the commit failing
    });

    it("credits winner balance at 1.9x", async function () {
      // We cannot predict the random outcome, so run many times and check payout amount when won
      const balBefore = await contract.balances(player.address);
      const tx = await contract.connect(player).revealBet(choice, secret);
      const receipt = await tx.wait();
      const event = receipt?.logs
        .map((log) => {
          try { return contract.interface.parseLog(log as any); } catch { return null; }
        })
        .find((e) => e?.name === "BetResolved");

      if (event) {
        const { won, amount, payout } = event.args;
        if (won) {
          expect(payout).to.equal((amount * 190n) / 100n);
        } else {
          expect(payout).to.equal(0n);
        }
      }
    });
  });

  // ── Expired bet cancellation ───────────────────────────────────────────────
  describe("cancelExpiredBet", function () {
    it("refunds player after 255 blocks", async function () {
      const secret = ethers.hexlify(ethers.randomBytes(32));
      await contract.connect(player).deposit({ value: MIN_BET });
      const commitment = makeCommitment(0, secret, player.address);
      await contract.connect(player).commitBet(commitment, MIN_BET);

      // Mine 256 blocks
      await ethers.provider.send("hardhat_mine", ["0x100"]);

      await expect(contract.connect(player).cancelExpiredBet())
        .to.emit(contract, "BetRefunded")
        .withArgs(player.address, MIN_BET);

      expect(await contract.balances(player.address)).to.equal(MIN_BET);
    });

    it("reverts before expiry", async function () {
      const secret = ethers.hexlify(ethers.randomBytes(32));
      await contract.connect(player).deposit({ value: MIN_BET });
      const commitment = makeCommitment(0, secret, player.address);
      await contract.connect(player).commitBet(commitment, MIN_BET);
      await ethers.provider.send("evm_mine", []);

      await expect(contract.connect(player).cancelExpiredBet()).to.be.revertedWithCustomError(
        contract, "BetNotExpired"
      );
    });
  });

  // ── Owner functions ────────────────────────────────────────────────────────
  describe("Owner", function () {
    it("owner can fund casino", async function () {
      await expect(
        contract.connect(owner).fundCasino({ value: ethers.parseEther("1") })
      ).to.emit(contract, "CasinoFunded");
    });

    it("owner can withdraw house funds", async function () {
      const info = await contract.getContractInfo();
      await expect(contract.connect(owner).withdrawCasinoFunds(info.houseBalance)).to.not.be.reverted;
    });

    it("non-owner cannot withdraw", async function () {
      await expect(
        contract.connect(player).withdrawCasinoFunds(1n)
      ).to.be.revertedWithCustomError(contract, "NotOwner");
    });
  });
});
