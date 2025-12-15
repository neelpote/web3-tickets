const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying Web3 Ticketing System to Sepolia Testnet...\n");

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
    console.log("\n🚰 Get Sepolia ETH from these faucets:");
    console.log("1. https://sepoliafaucet.com/");
    console.log("2. https://www.alchemy.com/faucets/ethereum-sepolia");
    console.log("3. https://sepolia-faucet.pk910.de/");
    console.log("4. https://faucet.quicknode.com/ethereum/sepolia");
    console.log("\n📝 Use this address:", deployer.address);
    console.log("\n⏳ Come back when you have at least 0.01 ETH for gas fees.");
    return;
  }

  console.log("✅ Sufficient balance for deployment!");

  // Deploy the contract
  console.log("\n🔨 Deploying Web3TicketingSystem contract...");
  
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
    chainId: Number(network.chainId)
  };

  console.log("\n📋 Deployment Summary:");
  console.log("=".repeat(60));
  console.log(`Network: Sepolia Testnet`);
  console.log(`Chain ID: ${deploymentInfo.chainId}`);
  console.log(`Contract Address: ${deploymentInfo.contractAddress}`);
  console.log(`Deployer/Owner: ${deploymentInfo.deployer}`);
  console.log(`Transaction: ${deploymentInfo.deploymentHash}`);
  console.log(`Timestamp: ${deploymentInfo.timestamp}`);
  console.log("=".repeat(60));

  console.log("\n🎯 Next Steps:");
  console.log("1. Add Sepolia network to MetaMask:");
  console.log("   - Network Name: Sepolia Testnet");
  console.log("   - RPC URL: https://ethereum-sepolia-rpc.publicnode.com");
  console.log("   - Chain ID: 11155111");
  console.log("   - Currency Symbol: ETH");
  console.log("   - Block Explorer: https://sepolia.etherscan.io");
  console.log("2. Import your private key into MetaMask (if not already done)");
  console.log("3. Switch to Sepolia network in MetaMask");
  console.log("4. Open the Web3 Tickets app and connect");
  console.log("5. Verify your account and start creating events!");

  console.log("\n🔗 View on Etherscan:");
  console.log(`https://sepolia.etherscan.io/address/${contractAddress}`);

  return deploymentInfo;
}

// Handle errors
main()
  .then((deploymentInfo) => {
    console.log("\n🎉 Sepolia deployment completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    
    if (error.message.includes("insufficient funds")) {
      console.log("\n💡 Solution: Get Sepolia ETH from faucets listed above");
    } else if (error.message.includes("network")) {
      console.log("\n💡 Solution: Check your internet connection and RPC URL");
    }
    
    process.exit(1);
  });