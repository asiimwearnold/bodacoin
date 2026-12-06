// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Burnable} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title BodaCoin
/// @notice Fixed-supply ERC-20 token. The entire supply is minted once at deployment.
///         Holders can burn their own tokens. No further minting is possible.
contract BodaCoin is ERC20, ERC20Burnable, ERC20Permit, Ownable {
    uint256 public constant INITIAL_SUPPLY = 1_000_000_000 * 10 ** 18; // 1 billion BODA

    constructor(address initialOwner)
        ERC20("Boda Coin", "BODA")
        ERC20Permit("Boda Coin")
        Ownable(initialOwner)
    {
        _mint(initialOwner, INITIAL_SUPPLY);
    }
}
