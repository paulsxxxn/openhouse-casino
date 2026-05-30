// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CoinFlip — Provably Fair Casino
 * @notice Commit-reveal scheme: player commits keccak256(choice, secret, address),
 *         then reveals. Randomness uses blockhash + player secret + block.prevrandao.
 * @dev House edge: pays 1.9x on win (5% edge). Min 0.01 ETH, Max 0.1 ETH.
 */
contract CoinFlip {
    address public owner;

    uint256 public constant MIN_BET = 0.01 ether;
    uint256 public constant MAX_BET = 0.1 ether;
    uint256 public constant PAYOUT_NUMERATOR = 190;   // 1.9x
    uint256 public constant PAYOUT_DENOMINATOR = 100;

    // Tracks total ETH owed to players so house balance can be calculated
    uint256 public totalPlayerBalance;

    struct BetRecord {
        bytes32 commitment;
        uint256 amount;
        uint256 commitBlock;
        bool    resolved;
        bool    won;
        uint8   choice;      // 0 = heads, 1 = tails
        uint8   result;      // 0 = heads, 1 = tails
        uint256 payout;
        uint256 timestamp;
    }

    mapping(address => uint256)    public balances;
    mapping(address => BetRecord)  public pendingBets;
    mapping(address => BetRecord[]) private _betHistory;

    // ── Events ────────────────────────────────────────────────────────────────
    event Deposited(address indexed player, uint256 amount);
    event Withdrawn(address indexed player, uint256 amount);
    event BetCommitted(address indexed player, bytes32 commitment, uint256 amount);
    event BetResolved(
        address indexed player,
        uint8   choice,
        uint8   result,
        bool    won,
        uint256 amount,
        uint256 payout,
        uint256 timestamp
    );
    event CasinoFunded(address indexed funder, uint256 amount);
    event BetRefunded(address indexed player, uint256 amount);

    // ── Errors ────────────────────────────────────────────────────────────────
    error NotOwner();
    error MustSendETH();
    error InvalidBetAmount();
    error InsufficientPlayerBalance();
    error InsufficientHouseBalance();
    error NoPendingBet();
    error BetAlreadyPending();
    error InvalidReveal();
    error WaitForNextBlock();
    error BetExpired();
    error BetNotExpired();
    error TransferFailed();

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    constructor() payable {
        owner = msg.sender;
    }

    receive() external payable {
        emit CasinoFunded(msg.sender, msg.value);
    }

    // ── Player: deposit / withdraw ────────────────────────────────────────────

    function deposit() external payable {
        if (msg.value == 0) revert MustSendETH();
        totalPlayerBalance += msg.value;
        balances[msg.sender] += msg.value;
        emit Deposited(msg.sender, msg.value);
    }

    function withdraw(uint256 amount) external {
        if (balances[msg.sender] < amount) revert InsufficientPlayerBalance();
        unchecked {
            totalPlayerBalance -= amount;
            balances[msg.sender] -= amount;
        }
        _safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount);
    }

    // ── Betting: commit / reveal ──────────────────────────────────────────────

    /**
     * @notice Step 1 — commit a hashed bet.
     * @param commitment keccak256(abi.encodePacked(choice, secret, msg.sender))
     * @param betAmount  ETH amount to wager (from player's deposited balance)
     */
    function commitBet(bytes32 commitment, uint256 betAmount) external {
        if (betAmount < MIN_BET || betAmount > MAX_BET) revert InvalidBetAmount();
        if (balances[msg.sender] < betAmount)           revert InsufficientPlayerBalance();
        if (pendingBets[msg.sender].commitment != bytes32(0)) revert BetAlreadyPending();

        // After absorbing betAmount, house must still cover max payout
        uint256 maxPayout  = (betAmount * PAYOUT_NUMERATOR) / PAYOUT_DENOMINATOR;
        uint256 houseFunds = address(this).balance - totalPlayerBalance + betAmount;
        if (houseFunds < maxPayout) revert InsufficientHouseBalance();

        unchecked {
            totalPlayerBalance -= betAmount;
            balances[msg.sender] -= betAmount;
        }

        pendingBets[msg.sender] = BetRecord({
            commitment:  commitment,
            amount:      betAmount,
            commitBlock: block.number,
            resolved:    false,
            won:         false,
            choice:      0,
            result:      0,
            payout:      0,
            timestamp:   block.timestamp
        });

        emit BetCommitted(msg.sender, commitment, betAmount);
    }

    /**
     * @notice Step 2 — reveal choice + secret to resolve the bet.
     * @param choice  0 = heads, 1 = tails
     * @param secret  The raw secret used to form the commitment
     */
    function revealBet(uint8 choice, bytes32 secret) external {
        BetRecord storage bet = pendingBets[msg.sender];
        if (bet.commitment == bytes32(0))          revert NoPendingBet();
        if (block.number <= bet.commitBlock)        revert WaitForNextBlock();
        if (block.number > bet.commitBlock + 255)   revert BetExpired();

        bytes32 expected = keccak256(abi.encodePacked(choice, secret, msg.sender));
        if (bet.commitment != expected) revert InvalidReveal();

        // Provably fair: blockhash (fixed at commit block) + player secret + RANDAO
        bytes32 blockHash  = blockhash(bet.commitBlock);
        uint256 randomness = uint256(
            keccak256(abi.encodePacked(blockHash, secret, msg.sender, block.prevrandao))
        );
        uint8 result = uint8(randomness % 2);

        bool    won    = (choice == result);
        uint256 payout = won ? (bet.amount * PAYOUT_NUMERATOR) / PAYOUT_DENOMINATOR : 0;

        bet.resolved  = true;
        bet.won       = won;
        bet.choice    = choice;
        bet.result    = result;
        bet.payout    = payout;

        if (won) {
            totalPlayerBalance += payout;
            balances[msg.sender] += payout;
        }

        _betHistory[msg.sender].push(bet);
        delete pendingBets[msg.sender];

        emit BetResolved(msg.sender, choice, result, won, bet.amount, payout, block.timestamp);
    }

    /**
     * @notice Refund a bet that was never revealed within 255 blocks.
     *         (blockhash becomes unavailable after 256 blocks)
     */
    function cancelExpiredBet() external {
        BetRecord storage bet = pendingBets[msg.sender];
        if (bet.commitment == bytes32(0))           revert NoPendingBet();
        if (block.number <= bet.commitBlock + 255)  revert BetNotExpired();

        uint256 refund = bet.amount;
        delete pendingBets[msg.sender];

        totalPlayerBalance += refund;
        balances[msg.sender] += refund;

        emit BetRefunded(msg.sender, refund);
    }

    // ── Owner functions ───────────────────────────────────────────────────────

    function fundCasino() external payable onlyOwner {
        emit CasinoFunded(msg.sender, msg.value);
    }

    function withdrawCasinoFunds(uint256 amount) external onlyOwner {
        uint256 houseBalance = address(this).balance - totalPlayerBalance;
        if (houseBalance < amount) revert InsufficientHouseBalance();
        _safeTransfer(owner, amount);
    }

    // ── Views ─────────────────────────────────────────────────────────────────

    function getBetHistory(address player) external view returns (BetRecord[] memory) {
        return _betHistory[player];
    }

    function getContractInfo() external view returns (
        uint256 contractBalance,
        uint256 houseBalance,
        uint256 minBet,
        uint256 maxBet
    ) {
        contractBalance = address(this).balance;
        houseBalance    = address(this).balance - totalPlayerBalance;
        minBet          = MIN_BET;
        maxBet          = MAX_BET;
    }

    function hasPendingBet(address player) external view returns (bool) {
        return pendingBets[player].commitment != bytes32(0);
    }

    // ── Internal ──────────────────────────────────────────────────────────────

    function _safeTransfer(address to, uint256 amount) internal {
        (bool ok,) = payable(to).call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
