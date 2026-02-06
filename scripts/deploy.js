const hre = require("hardhat");

async function main() {
  console.log("Deploying LoanBond contract...");

  // Get the contract factory
  const LoanBond = await hre.ethers.getContractFactory("LoanBond");

  // Deploy the contract
  const loanBond = await LoanBond.deploy();

  await loanBond.waitForDeployment();

  const address = await loanBond.getAddress();

  console.log("✅ LoanBond deployed to:", address);
  console.log("\n📋 Save this address for your frontend!");
  console.log("Contract Address:", address);

  // Get deployer info
  const [deployer] = await hre.ethers.getSigners();
  console.log("\n👤 Deployed by:", deployer.address);

  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Deployer balance:", hre.ethers.formatEther(balance), "ETH");

  console.log("\n✅ Deployment complete!");
  console.log("\n📝 Next steps:");
  console.log("1. Copy the contract address above");
  console.log("2. Update CONTRACT_ADDRESS in frontend/src/utils/contract.js");
  console.log("3. Start your frontend: npm run frontend");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
