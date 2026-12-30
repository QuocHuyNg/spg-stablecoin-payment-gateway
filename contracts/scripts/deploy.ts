import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying TestStablecoin (tUSDP, 6 decimals) with:", deployer.address);

  const Factory = await ethers.getContractFactory("TestStablecoin");
  const token = await Factory.deploy(deployer.address);
  await token.waitForDeployment();

  const addr = await token.getAddress();
  console.log("tUSDP deployed at:", addr);

  const recipients = [
    { label: "Customer Shop A", address: "0x4a5842dFA0540A93D24ef594918a1b1a190EA41F", amount: "10000" },
    { label: "Shop A Refund Wallet (idx 10)", address: "0xeBAd455C3624C31A3120A81B04a9C787E085F611", amount: "2000" },
    { label: "Shop B Refund Wallet (idx 11)", address: "0x9a0274Ef9E4253e1278C452522E1e23914465975", amount: "2000" },
  ];

  for (const r of recipients) {
    const tx = await token.mint(r.address, ethers.parseUnits(r.amount, 6));
    await tx.wait();
    console.log(`Minted ${r.amount} tUSDP -> ${r.label} (${r.address}) | tx=${tx.hash}`);
  }

  console.log("Update TOKEN_CONTRACT_ADDRESS=" + addr + " and TOKEN_SYMBOL=tUSDP in your .env file.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

