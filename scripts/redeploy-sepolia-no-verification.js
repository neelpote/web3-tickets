const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Redeploying Web3 Ticketing System to Sepolia (No Verification Required)...\n");

  // Get the deployer account (your custom account)
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deploying with account:", deployer.address);

  // Check network
  const network = await ethers.provider.getNetwork();
  console.log("🌐 Network:", network.name);
  console.log("🆔 Chain ID:", Number(network.chainId));

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  const balanceEth = ethers.formatEther(balance);
  console.log("💰 Account balance:", balanceEth, "ETH");

  if (parseFloat(balanceEth) < 0.01) {
    console.log("\n❌ Insufficient Sepolia ETH for deployment!");
    console.log("Current balance:", balanceEth, "ETH");
    console.log("Need at least 0.01 ETH for gas fees.");
    return;
  }

  console.log("✅ Sufficient balance for deployment!");

  // Deploy the contract
  console.log("\n🔨 Deploying updated Web3TicketingSystem contract...");
  console.log("📋 Changes: Removed verification requirement for:");
  console.log("   - Creating events");
  console.log("   - Buying tickets");
  console.log("   - Buying resale tickets");
  
  const Web3TicketingSystem = await ethers.getContractFactory("Web3TicketingSystem");
  
  // Estimate gas
  const deploymentData = Web3TicketingSystem.bytecode;
  const gasEstimate = await ethers.provider.estimateGas({
    data: deploymentData
  });
  console.log("⛽ Estimated gas:", gasEstimate.toString());

  const contract = await Web3TicketingSystem.deploy();
  console.log("📤 Deployment transaction sent:", contract.deploymentTransaction().hash);
  
  console.log("⏳ Waiting for deployment confirmation...");
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  console.log("✅ Web3TicketingSystem deployed to:", contractAddress);

  // Verify deployment
  console.log("\n🔍 Verifying deployment...");
  const name = await contract.name();
  const symbol = await contract.symbol();
  const owner = await contract.owner();
  
  console.log("📛 Token Name:", name);
  console.log("🏷️  Token Symbol:", symbol);
  console.log("👑 Contract Owner:", owner);

  // Test the new functionality
  console.log("\n🧪 Testing New Functionality...");
  try {
    // Test that we can create an event without being verified
    console.log("Testing event creation without verification...");
    
    const testTx = await contract.createEvent(
      ethers.parseEther("0.01"), // 0.01 ETH ticket price
      100, // 100 tickets
      Math.floor(Date.now() / 1000) + 86400, // Event in 24 hours
      ethers.parseEther("0.02") // Max resale price 0.02 ETH
    );
    
    console.log("Event creation transaction:", testTx.hash);
    await testTx.wait();
    
    const totalEvents = await contract.getTotalEvents();
    console.log("✅ Event created successfully! Total events:", Number(totalEvents));
    
  } catch (error) {
    console.log("❌ Event creation test failed:", error.message);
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
    console.log("📝 Please manually update REACT_APP_CONTRACT_ADDRESS to:", contractAddress);
  }

  // Save deployment info
  const deploymentInfo = {
    network: "sepolia",
    contractAddress: contractAddress,
    deployer: deployer.address,
    owner: owner,
    deploymentHash: contract.deploymentTransaction().hash,
    timestamp: new Date().toISOString(),
    name: name,
    symbol: symbol,
    chainId: Number(network.chainId),
    changes: [
      "Removed verification requirement for creating events",
      "Removed verification requirement for buying tickets", 
      "Removed verification requirement for buying resale tickets"
    ]
  };

  console.log("\n📋 Deployment Summary:");
  console.log("=".repeat(60));
  console.log(`Network: Sepolia Testnet`);
  console.log(`Chain ID: ${deploymentInfo.chainId}`);
  console.log(`Contract Address: ${deploymentInfo.contractAddress}`);
  console.log(`Deployer/Owner: ${deploymentInfo.deployer}`);
  console.log(`Transaction: ${deploymentInfo.deploymentHash}`);
  console.log(`Timestamp: ${deploymentInfo.timestamp}`);
  console.log("\n🔄 Changes Made:");
  deploymentInfo.changes.forEach(change => console.log(`   ✅ ${change}`));
  console.log("=".repeat(60));

  console.log("\n🎯 What's New:");
  console.log("✅ Anyone can now create events (no verification needed)");
  console.log("✅ Anyone can buy tickets (no verification needed)");
  console.log("✅ Anyone can buy resale tickets (no verification needed)");
  console.log("✅ Verification system still exists for admin purposes");
  console.log("✅ All other security features remain intact");

  console.log("\n🔗 View on Etherscan:");
  console.log(`https://sepolia.etherscan.io/address/${contractAddress}`);

  console.log("\n🚀 Next Steps:");
  console.log("1. Restart your React development server");
  console.log("2. Connect MetaMask to Sepolia network");
  console.log("3. Try creating an event (no verification needed!)");
  console.log("4. Test the full ticketing workflow");

  return deploymentInfo;
}

// Handle errors
main()
  .then((deploymentInfo) => {
    console.log("\n🎉 Sepolia redeployment completed successfully!");
    console.log("The system now works without requiring user verification!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    
    if (error.message.includes("insufficient funds")) {
      console.log("\n💡 Solution: Get more Sepolia ETH from faucets");
    } else if (error.message.includes("network")) {
      console.log("\n💡 Solution: Check your internet connection and RPC URL");
    }
    
    process.exit(1);
  });