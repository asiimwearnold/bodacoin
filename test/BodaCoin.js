const { expect } = require("chai");
const { ethers } = require("hardhat");

async function expectRevert(promise) {
  let reverted = false;
  try {
    await promise;
  } catch {
    reverted = true;
  }
  expect(reverted).to.equal(true);
}

describe("BodaCoin", function () {
  let boda, owner, alice;
  const INITIAL_SUPPLY = ethers.parseUnits("1000000000", 18);

  beforeEach(async () => {
    [owner, alice] = await ethers.getSigners();
    const BodaCoin = await ethers.getContractFactory("BodaCoin");
    boda = await BodaCoin.deploy(owner.address);
    await boda.waitForDeployment();
  });

  it("has the right name, symbol, decimals, owner and supply", async () => {
    expect(await boda.name()).to.equal("Boda Coin");
    expect(await boda.symbol()).to.equal("BODA");
    expect(await boda.decimals()).to.equal(18n);
    expect(await boda.owner()).to.equal(owner.address);
    expect(await boda.totalSupply()).to.equal(INITIAL_SUPPLY);
    expect(await boda.balanceOf(owner.address)).to.equal(INITIAL_SUPPLY);
  });

  it("has no mint function", () => {
    const hasMint = boda.interface.fragments.some((fragment) => fragment.type === "function" && fragment.name === "mint");
    expect(hasMint).to.equal(false);
  });

  it("transfers tokens", async () => {
    await boda.transfer(alice.address, ethers.parseUnits("100", 18));
    expect(await boda.balanceOf(alice.address)).to.equal(ethers.parseUnits("100", 18));
  });

  it("rejects transfers to the zero address", async () => {
    await expectRevert(boda.transfer(ethers.ZeroAddress, ethers.parseUnits("1", 18)));
  });

  it("supports approve and transferFrom", async () => {
    const amount = ethers.parseUnits("50", 18);
    await boda.approve(alice.address, amount);
    expect(await boda.allowance(owner.address, alice.address)).to.equal(amount);
    await boda.connect(alice).transferFrom(owner.address, alice.address, amount);
    expect(await boda.balanceOf(alice.address)).to.equal(amount);
  });

  it("lets holders burn their tokens", async () => {
    const before = await boda.totalSupply();
    await boda.burn(ethers.parseUnits("1", 18));
    expect(await boda.totalSupply()).to.equal(before - ethers.parseUnits("1", 18));
  });

  it("rejects burning more than the balance", async () => {
    await expectRevert(boda.connect(alice).burn(ethers.parseUnits("1", 18)));
  });

  it("supports burnFrom with an allowance", async () => {
    const amount = ethers.parseUnits("5", 18);
    await boda.approve(alice.address, amount);
    await boda.connect(alice).burnFrom(owner.address, amount);
    expect(await boda.totalSupply()).to.equal(INITIAL_SUPPLY - amount);
    expect(await boda.allowance(owner.address, alice.address)).to.equal(0n);
  });

  it("supports EIP-2612 permit", async () => {
    const value = ethers.parseUnits("25", 18);
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 3600);
    const nonce = await boda.nonces(owner.address);
    const { chainId } = await ethers.provider.getNetwork();
    const domain = { name: "Boda Coin", version: "1", chainId, verifyingContract: await boda.getAddress() };
    const types = {
      Permit: [
        { name: "owner", type: "address" },
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" },
      ],
    };
    const signature = await owner.signTypedData(domain, types, {
      owner: owner.address,
      spender: alice.address,
      value,
      nonce,
      deadline,
    });
    const { v, r, s } = ethers.Signature.from(signature);

    await boda.permit(owner.address, alice.address, value, deadline, v, r, s);
    expect(await boda.allowance(owner.address, alice.address)).to.equal(value);
    await boda.connect(alice).transferFrom(owner.address, alice.address, value);
    expect(await boda.balanceOf(alice.address)).to.equal(value);
  });

  it("rejects an expired permit", async () => {
    const value = 1n;
    const deadline = BigInt(Math.floor(Date.now() / 1000) - 60);
    const nonce = await boda.nonces(owner.address);
    const { chainId } = await ethers.provider.getNetwork();
    const domain = { name: "Boda Coin", version: "1", chainId, verifyingContract: await boda.getAddress() };
    const types = {
      Permit: [
        { name: "owner", type: "address" },
        { name: "spender", type: "address" },
        { name: "value", type: "uint256" },
        { name: "nonce", type: "uint256" },
        { name: "deadline", type: "uint256" },
      ],
    };
    const signature = await owner.signTypedData(domain, types, {
      owner: owner.address,
      spender: alice.address,
      value,
      nonce,
      deadline,
    });
    const { v, r, s } = ethers.Signature.from(signature);

    await expectRevert(boda.permit(owner.address, alice.address, value, deadline, v, r, s));
  });
});
