const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("BodaCoin", function () {
  let boda, owner, alice;

  beforeEach(async () => {
    [owner, alice] = await ethers.getSigners();
    const BodaCoin = await ethers.getContractFactory("BodaCoin");
    boda = await BodaCoin.deploy(owner.address);
    await boda.waitForDeployment();
  });

  it("has the right name, symbol and supply", async () => {
    expect(await boda.name()).to.equal("Boda Coin");
    expect(await boda.symbol()).to.equal("BODA");
    expect(await boda.totalSupply()).to.equal(ethers.parseUnits("1000000000", 18));
    expect(await boda.balanceOf(owner.address)).to.equal(await boda.totalSupply());
  });

  it("transfers tokens", async () => {
    await boda.transfer(alice.address, ethers.parseUnits("100", 18));
    expect(await boda.balanceOf(alice.address)).to.equal(ethers.parseUnits("100", 18));
  });

  it("lets holders burn their tokens", async () => {
    const before = await boda.totalSupply();
    await boda.burn(ethers.parseUnits("1", 18));
    expect(await boda.totalSupply()).to.equal(before - ethers.parseUnits("1", 18));
  });
});
