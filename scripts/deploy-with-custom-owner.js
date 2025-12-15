const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting Web3 Ticketing System deployment with custom owner...");

  // Get the deployer account (Hardhat default)
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);

  // Your custom owner address
  const customOwner = "0xd27e1F728e33963c70EB1F016d34f68a9d2496d4";
  console.log("👑 Custom owner will be:", customOwner);

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("💰 Deployer balance:", ethers.formatEther(balance), "ETH");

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
  const currentOwner = await contract.owner();
  
  console.log("📛 Token Name:", name);
  console.log("🏷️  Token Symbol:", symbol);
  console.log("👑 Current Owner:", currentOwner);

  // Transfer ownership to custom owner
  console.log("\n🔄 Transferring ownership to custom owner...");
  try {
    const transferTx = await contract.transferOwnership(customOwner);
    await transferTx.wait();
    console.log("✅ Ownership transferred successfully!");
    
    // Verify new owner
    const newOwner = await contract.owner();
    console.log("👑 New Owner:", newOwner);
    
    if (newOwner.toLowerCase() === customOwner.toLowerCase()) {
      console.log("🎉 Ownership transfer confirmed!");
    } else {
      console.log("❌ Ownership transfer failed!");
    }
  } catch (error) {
    console.error("❌ Failed to transfer ownership:", error.message);
  }

  // Update .env file with new contract address
  const fs = require('fs');
  const path = require('path');
  
  try {
    const envPath = path.join(__dirname, '..', '.env');
    let envContent = fs.readFileSync(envPath, 'utf8');
    
    // Update contract address
    envContent = envContent.replace(
      /REACT_APP_CONTRACT_ADDRESS=.*/,
      `REACT_APP_CONTRACT_ADDRESS=${contractAddress}`
    );
    
    fs.writeFileSync(envPath, envContent);
    console.log("✅ Updated .env file with new contract address");
  } catch (error) {
    console.log("⚠️  Could not update .env file:", error.message);
  }

  // Save deployment info
  const deploymentInfo = {
    network: "localhost",
    contractAddress: contractAddress,
    deployer: deployer.address,
    owner: customOwner,
    deploymentHash: contract.deploymentTransaction().hash,
    timestamp: new Date().toISOString(),
    name: name,
    symbol: symbol
  };

  console.log("\n📋 Deployment Summary:");
  console.log("=".repeat(50));
  console.log(`Network: ${deploymentInfo.network}`);
  console.log(`Contract Address: ${deploymentInfo.contractAddress}`);
  console.log(`Deployer: ${deploymentInfo.deployer}`);
  console.log(`Owner: ${deploymentInfo.owner}`);
  console.log(`Transaction: ${deploymentInfo.deploymentHash}`);
  console.log(`Timestamp: ${deploymentInfo.timestamp}`);
  console.log("=".repeat(50));

  console.log("\n🎯 Next Steps:");
  console.log("1. Import your private key into MetaMask");
  console.log("2. Add Hardhat localhost network to MetaMask:");
  console.log("   - Network Name: Hardhat Localhost");
  console.log("   - RPC URL: http://127.0.0.1:8545");
  console.log("   - Chain ID: 31337");
  console.log("   - Currency Symbol: ETH");
  console.log("3. Connect MetaMask with your account");
  console.log("4. You can now verify users and create events");
  console.log("5. Your account:", customOwner);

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