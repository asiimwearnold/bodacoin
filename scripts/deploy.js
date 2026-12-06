const { ethers, network } = require("hardhat");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log(`Network:  ${network.name}`);
  console.log(`Deployer: ${deployer.address}`);

  const BodaCoin = await ethers.getContractFactory("BodaCoin");
  const boda = await BodaCoin.deploy(deployer.address);
  await boda.waitForDeployment();

  const address = await boda.getAddress();
  console.log(`Boda Coin (BODA) deployed to: ${address}`);
  console.log(`Verify with: npx hardhat verify --network ${network.name} ${address} ${deployer.address}`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
