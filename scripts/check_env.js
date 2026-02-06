const hre = require("hardhat");

async function main() {
    console.log("Hardhat loaded successfully!");
    console.log("Version:", require("hardhat/package.json").version);
    console.log("Config:", hre.config.solidity.version);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Error loading Hardhat:");
        console.error(error);
        process.exit(1);
    });
