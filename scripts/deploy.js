const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting Web3 Ticketing System deployment...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(balance), "ETH");

  // Deploy the contract
  console.log("\n🔨 Deploying Web3TicketingSystem contract...");
  
  const Web3TicketingSystem = await ethers.getContractFactory("Web3TicketingSystem");
  const contract = await Web3TicketingSystem.deploy();
  
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log("✅ Web3TicketingSystem deployed to:", contractAddress);
  console.log("🔗 Transaction hash:", contract.deploymentTransaction().hash);

  // Verify deployment
  console.log("\n🔍 Verifying deployment...");
  const name = await contract.name();
  const symbol = await contract.symbol();
  const owner = await contract.owner();
  
  console.log("📛 Token Name:", name);
  console.log("🏷️  Token Symbol:", symbol);
  console.log("👑 Contract Owner:", owner);

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: contractAddress,
    deployer: deployer.address,
    deploymentHash: contract.deploymentTransaction().hash,
    timestamp: new Date().toISOString(),
    name: name,
    symbol: symbol,
    owner: owner
  };

  console.log("\n📋 Deployment Summary:");
  console.log("=".repeat(50));
  console.log(`Network: ${deploymentInfo.network}`);
  console.log(`Contract Address: ${deploymentInfo.contractAddress}`);
  console.log(`Deployer: ${deploymentInfo.deployer}`);
  console.log(`Transaction: ${deploymentInfo.deploymentHash}`);
  console.log(`Timestamp: ${deploymentInfo.timestamp}`);
  console.log("=".repeat(50));

  // Instructions for frontend integration
  console.log("\n🔧 Frontend Integration:");
  console.log("Add this to your .env file:");
  console.log(`REACT_APP_CONTRACT_ADDRESS=${contractAddress}`);
  
  if (hre.network.name === "sepolia") {
    console.log("REACT_APP_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your-api-key");
    console.log("REACT_APP_CHAIN_ID=11155111");
  } else if (hre.network.name === "goerli") {
    console.log("REACT_APP_RPC_URL=https://eth-goerli.g.alchemy.com/v2/your-api-key");
    console.log("REACT_APP_CHAIN_ID=5");
  } else if (hre.network.name === "localhost") {
    console.log("REACT_APP_RPC_URL=http://127.0.0.1:8545");
    console.log("REACT_APP_CHAIN_ID=31337");
  }

  console.log("\n🎯 Next Steps:");
  console.log("1. Update your .env file with the contract address");
  console.log("2. Verify the contract on Etherscan (if on testnet)");
  console.log("3. Test the contract functions");
  console.log("4. Verify users before they can create events");

  // If on testnet, show verification command
  if (hre.network.name === "sepolia" || hre.network.name === "goerli") {
    console.log("\n🔍 To verify on Etherscan:");
    console.log(`npx hardhat verify --network ${hre.network.name} ${contractAddress}`);
  }

  return deploymentInfo;
}

// Handle errors
main()
  .then((deploymentInfo) => {
    console.log("\n🎉 Deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });