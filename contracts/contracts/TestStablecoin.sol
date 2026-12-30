// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title TestStablecoin (tUSDP)
 * @notice ERC-20 test token with 6 decimals simulating a payment stablecoin on Ethereum Sepolia.
 */
contract TestStablecoin is ERC20, Ownable {
    uint8 private constant _DECIMALS = 6;

    constructor(address initialOwner) ERC20("Test USD Payment", "tUSDP") Ownable(initialOwner) {
        _mint(initialOwner, 1_000_000 * (10 ** _DECIMALS));
    }

    function decimals() public pure override returns (uint8) {
        return _DECIMALS;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    function faucet(uint256 amount) external {
        require(amount <= 10_000 * (10 ** _DECIMALS), "Max 10,000 tUSDP per faucet call");
        _mint(msg.sender, amount);
    }
}

