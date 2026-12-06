require("@nomicfoundation/hardhat-ethers");
require("@nomicfoundation/hardhat-verify");
require("dotenv").config();

const { PRIVATE_KEY, SEPOLIA_RPC_URL, POLYGON_RPC_URL, BSC_RPC_URL, ETHERSCAN_API_KEY } = process.env;
const accounts = PRIVATE_KEY ? [PRIVATE_KEY] : [];

module.exports = {
  solidity: { version: "0.8.24", settings: { optimizer: { enabled: true, runs: 200 } } },
  networks: {
    sepolia: { url: SEPOLIA_RPC_URL || "", accounts },
    polygon: { url: POLYGON_RPC_URL || "https://polygon-rpc.com", accounts },
    bsc: { url: BSC_RPC_URL || "https://bsc-dataseed.binance.org", accounts },
  },
  etherscan: { apiKey: ETHERSCAN_API_KEY || "" },
};
