import { ethers } from 'ethers';

// Smart Contract ABI (Application Binary Interface)
const CONTRACT_ABI = [
  // Events
  "event EventCreated(uint256 indexed eventId)",
  "event TicketMinted(uint256 indexed tokenId, uint256 indexed eventId)",
  "event TicketListed(uint256 indexed tokenId)",
  "event TicketResold(uint256 indexed tokenId)",
  "event UserVerified(address indexed user)",
  "event EventCancelled(uint256 indexed eventId)",
  "event TicketUsed(uint256 indexed tokenId)",

  // Read Functions
  "function verifiedUsers(address) view returns (bool)",
  "function events(uint256) view returns (address organizer, uint32 totalTickets, uint32 ticketsSold, bool isActive, bool isCancelled, uint96 ticketPrice, uint96 maxResalePrice, uint64 eventDate)",
  "function tickets(uint256) view returns (address originalBuyer, uint96 originalPrice, uint256 eventId, uint64 purchaseTimestamp, uint8 resaleCount, bool isUsed)",
  "function resaleListings(uint256) view returns (address seller, uint96 price, bool isActive)",
  "function pendingWithdrawals(address) view returns (uint256)",
  "function getUserTicketCount(address user, uint256 eventId) view returns (uint8)",
  "function getTotalEvents() view returns (uint256)",
  "function getTotalTickets() view returns (uint256)",
  "function getEvent(uint256 eventId) view returns (tuple(address organizer, uint32 totalTickets, uint32 ticketsSold, bool isActive, bool isCancelled, uint96 ticketPrice, uint96 maxResalePrice, uint64 eventDate))",
  "function getTicket(uint256 tokenId) view returns (tuple(address originalBuyer, uint96 originalPrice, uint256 eventId, uint64 purchaseTimestamp, uint8 resaleCount, bool isUsed))",
  "function ownerOf(uint256 tokenId) view returns (address)",

  // Write Functions
  "function verifyUser(address user)",
  "function createEvent(uint96 ticketPrice, uint32 totalTickets, uint64 eventDate, uint96 maxResalePrice) returns (uint256)",
  "function cancelEvent(uint256 eventId)",
  "function buyTickets(uint256 eventId, uint8 quantity) payable returns (uint256[])",
  "function claimRefund(uint256 tokenId)",
  "function listTicket(uint256 tokenId)",
  "function cancelListing(uint256 tokenId)",
  "function buyResaleTicket(uint256 tokenId) payable",
  "function withdraw()",
  "function useTicket(uint256 tokenId)"
];

export class ContractService {
  constructor() {
    this.contractAddress = process.env.REACT_APP_CONTRACT_ADDRESS;
    this.provider = null;
    this.contract = null;
    this.signer = null;
  }

  // Helper method to add network to MetaMask
  static async addNetwork() {
    if (!window.ethereum) {
      throw new Error('MetaMask not found');
    }

    const chainId = parseInt(process.env.REACT_APP_CHAIN_ID);
    const chainIdHex = `0x${chainId.toString(16)}`;

    // Network configurations
    const networks = {
      31337: {
        chainName: 'Hardhat Localhost',
        rpcUrls: [process.env.REACT_APP_RPC_URL],
        blockExplorerUrls: null,
      },
      11155111: {
        chainName: 'Sepolia Testnet',
        rpcUrls: [process.env.REACT_APP_RPC_URL],
        blockExplorerUrls: ['https://sepolia.etherscan.io'],
      }
    };

    const networkConfig = networks[chainId];
    if (!networkConfig) {
      throw new Error(`Unsupported network: ${chainId}`);
    }

    try {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: chainIdHex,
          chainName: networkConfig.chainName,
          nativeCurrency: {
            name: 'Ethereum',
            symbol: 'ETH',
            decimals: 18,
          },
          rpcUrls: networkConfig.rpcUrls,
          blockExplorerUrls: networkConfig.blockExplorerUrls,
        }],
      });
      return true;
    } catch (error) {
      console.error('Failed to add network:', error);
      return false;
    }
  }

  // Helper method to switch to the configured network
  static async switchToNetwork() {
    if (!window.ethereum) {
      throw new Error('MetaMask not found');
    }

    const chainId = parseInt(process.env.REACT_APP_CHAIN_ID);
    const chainIdHex = `0x${chainId.toString(16)}`;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }],
      });
      return true;
    } catch (error) {
      if (error.code === 4902) {
        // Network doesn't exist, try to add it
        return await ContractService.addNetwork();
      }
      throw error;
    }
  }

  // Initialize the contract connection
  async initialize(walletProvider = null) {
    try {
      if (walletProvider && walletProvider === window.ethereum) {
        // Use MetaMask
        this.provider = new ethers.BrowserProvider(window.ethereum);
        
        // Ensure we're on the correct network
        const expectedChainId = parseInt(process.env.REACT_APP_CHAIN_ID);
        const expectedChainIdHex = `0x${expectedChainId.toString(16)}`;
        
        try {
          // Try to switch to the network first
          await ContractService.switchToNetwork();
          console.log('✅ Network switched successfully');
        } catch (switchError) {
          console.error('Failed to switch network:', switchError);
          const networkName = expectedChainId === 31337 ? 'Hardhat Localhost' : 'Sepolia Testnet';
          throw new Error(`Please switch to ${networkName} (Chain ID: ${expectedChainId}) in MetaMask`);
        }
        
        // Get signer after network is set
        this.signer = await this.provider.getSigner();
        
        // Verify we're on the correct network
        const network = await this.provider.getNetwork();
        if (Number(network.chainId) !== expectedChainId) {
          throw new Error(`Wrong network. Expected Chain ID: ${expectedChainId}, Got: ${Number(network.chainId)}`);
        }
        
      } else if (window.ethereum) {
        // Fallback to window.ethereum
        this.provider = new ethers.BrowserProvider(window.ethereum);
        this.signer = await this.provider.getSigner();
      } else {
        // Read-only mode
        this.provider = new ethers.JsonRpcProvider(process.env.REACT_APP_RPC_URL);
      }

      this.contract = new ethers.Contract(
        this.contractAddress,
        CONTRACT_ABI,
        this.signer || this.provider
      );

      console.log('✅ Contract service initialized successfully');
      console.log('📍 Contract Address:', this.contractAddress);
      console.log('🌐 Network:', await this.provider.getNetwork());
      
      return true;
    } catch (error) {
      console.error('Failed to initialize contract:', error);
      return false;
    }
  }

  // Verify user (admin function)
  async verifyUser(userAddress) {
    try {
      if (!this.signer) {
        throw new Error('No signer available. Please connect MetaMask.');
      }

      console.log('🔍 Verification Debug Info:');
      console.log('Contract Address:', this.contractAddress);
      console.log('User Address:', userAddress);
      console.log('Signer Address:', await this.signer.getAddress());
      
      // Check if user is already verified
      const isAlreadyVerified = await this.contract.verifiedUsers(userAddress);
      if (isAlreadyVerified) {
        throw new Error('User is already verified!');
      }
      
      // Check if signer is the owner
      const owner = await this.contract.owner();
      const signerAddress = await this.signer.getAddress();
      if (owner.toLowerCase() !== signerAddress.toLowerCase()) {
        throw new Error(`Only the contract owner can verify users. Owner: ${owner}, Your address: ${signerAddress}`);
      }
      
      console.log('✅ Pre-checks passed, sending transaction...');
      
      const tx = await this.contract.verifyUser(userAddress);
      console.log('Verification transaction sent:', tx.hash);
      
      const receipt = await tx.wait();
      console.log('Verification confirmed:', receipt.hash);
      
      return true;
    } catch (error) {
      console.error('Error verifying user:', error);
      
      // Provide more specific error messages
      if (error.message.includes('AlreadyVerified')) {
        throw new Error('This user is already verified!');
      } else if (error.message.includes('Ownable')) {
        throw new Error('Only the contract owner can verify users.');
      } else if (error.code === 4001) {
        throw new Error('Transaction cancelled by user.');
      } else if (error.message.includes('insufficient funds')) {
        throw new Error('Insufficient ETH for gas fees.');
      }
      
      throw error;
    }
  }

  // Check if user is verified
  async isUserVerified(address) {
    try {
      return await this.contract.verifiedUsers(address);
    } catch (error) {
      console.error('Error checking verification:', error);
      return false;
    }
  }

  // Get event details
  async getEvent(eventId) {
    try {
      // Use the events mapping directly instead of getEvent function
      const event = await this.contract.events(eventId);
      
      // Check if event exists (organizer should not be zero address)
      if (!event.organizer || event.organizer === '0x0000000000000000000000000000000000000000') {
        return null;
      }
      
      return {
        organizer: event.organizer,
        totalTickets: Number(event.totalTickets),
        ticketsSold: Number(event.ticketsSold),
        isActive: Boolean(event.isActive),
        isCancelled: Boolean(event.isCancelled),
        ticketPrice: ethers.formatEther(event.ticketPrice.toString()),
        maxResalePrice: ethers.formatEther(event.maxResalePrice.toString()),
        eventDate: Number(event.eventDate)
      };
    } catch (error) {
      console.error('Error getting event:', error);
      return null;
    }
  }

  // Get ticket details
  async getTicket(tokenId) {
    try {
      const ticket = await this.contract.getTicket(tokenId);
      return {
        originalBuyer: ticket.originalBuyer,
        originalPrice: ethers.formatEther(ticket.originalPrice),
        eventId: Number(ticket.eventId),
        purchaseTimestamp: Number(ticket.purchaseTimestamp),
        resaleCount: Number(ticket.resaleCount),
        isUsed: ticket.isUsed
      };
    } catch (error) {
      console.error('Error getting ticket:', error);
      return null;
    }
  }

  // Get resale listing
  async getResaleListing(tokenId) {
    try {
      const listing = await this.contract.resaleListings(tokenId);
      return {
        seller: listing.seller,
        price: ethers.formatEther(listing.price),
        isActive: listing.isActive
      };
    } catch (error) {
      console.error('Error getting resale listing:', error);
      return null;
    }
  }

  // Get user's pending withdrawals
  async getPendingWithdrawals(address) {
    try {
      const amount = await this.contract.pendingWithdrawals(address);
      return ethers.formatEther(amount);
    } catch (error) {
      console.error('Error getting pending withdrawals:', error);
      return '0';
    }
  }

  // Get user ticket count for an event
  async getUserTicketCount(address, eventId) {
    try {
      return Number(await this.contract.getUserTicketCount(address, eventId));
    } catch (error) {
      console.error('Error getting user ticket count:', error);
      return 0;
    }
  }

  // Get total events
  async getTotalEvents() {
    try {
      return Number(await this.contract.getTotalEvents());
    } catch (error) {
      console.error('Error getting total events:', error);
      return 0;
    }
  }

  // Get total tickets
  async getTotalTickets() {
    try {
      return Number(await this.contract.getTotalTickets());
    } catch (error) {
      console.error('Error getting total tickets:', error);
      return 0;
    }
  }

  // Create event
  async createEvent(ticketPrice, totalTickets, eventDate, maxResalePrice) {
    try {
      const ticketPriceWei = ethers.parseEther(ticketPrice.toString());
      const maxResalePriceWei = ethers.parseEther(maxResalePrice.toString());
      
      const tx = await this.contract.createEvent(
        ticketPriceWei,
        totalTickets,
        Math.floor(eventDate.getTime() / 1000), // Convert to Unix timestamp
        maxResalePriceWei
      );
      
      const receipt = await tx.wait();
      
      // Extract event ID from logs
      const eventCreatedLog = receipt.logs.find(log => 
        log.topics[0] === ethers.id("EventCreated(uint256)")
      );
      
      if (eventCreatedLog) {
        const eventId = ethers.AbiCoder.defaultAbiCoder().decode(
          ['uint256'], 
          eventCreatedLog.data
        )[0];
        return Number(eventId);
      }
      
      return null;
    } catch (error) {
      console.error('Error creating event:', error);
      throw error;
    }
  }

  // Buy tickets (1-5 at once)
  async buyTickets(eventId, quantity, ticketPrice) {
    try {
      const totalPrice = ethers.parseEther((parseFloat(ticketPrice) * quantity).toString());
      
      const tx = await this.contract.buyTickets(eventId, quantity, {
        value: totalPrice
      });
      
      const receipt = await tx.wait();
      
      // Extract token IDs from logs
      const ticketMintedLogs = receipt.logs.filter(log => 
        log.topics[0] === ethers.id("TicketMinted(uint256,uint256)")
      );
      
      const tokenIds = ticketMintedLogs.map(log => {
        const decoded = ethers.AbiCoder.defaultAbiCoder().decode(
          ['uint256', 'uint256'], 
          log.data
        );
        return Number(decoded[0]); // tokenId
      });
      
      return tokenIds;
    } catch (error) {
      console.error('Error buying tickets:', error);
      throw error;
    }
  }

  // List ticket for resale (uses fixed max resale price)
  async listTicket(tokenId) {
    try {
      const tx = await this.contract.listTicket(tokenId);
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error listing ticket:', error);
      throw error;
    }
  }

  // Cancel listing
  async cancelListing(tokenId) {
    try {
      const tx = await this.contract.cancelListing(tokenId);
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error cancelling listing:', error);
      throw error;
    }
  }

  // Buy resale ticket
  async buyResaleTicket(tokenId, price) {
    try {
      const priceWei = ethers.parseEther(price.toString());
      
      const tx = await this.contract.buyResaleTicket(tokenId, {
        value: priceWei
      });
      
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error buying resale ticket:', error);
      throw error;
    }
  }

  // Withdraw funds
  async withdraw() {
    try {
      const tx = await this.contract.withdraw();
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      throw error;
    }
  }

  // Cancel event (organizer only)
  async cancelEvent(eventId) {
    try {
      const tx = await this.contract.cancelEvent(eventId);
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error cancelling event:', error);
      throw error;
    }
  }

  // Claim refund for cancelled event
  async claimRefund(tokenId) {
    try {
      const tx = await this.contract.claimRefund(tokenId);
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error claiming refund:', error);
      throw error;
    }
  }

  // Use ticket (organizer only)
  async useTicket(tokenId) {
    try {
      const tx = await this.contract.useTicket(tokenId);
      await tx.wait();
      return true;
    } catch (error) {
      console.error('Error using ticket:', error);
      throw error;
    }
  }

  // Get ticket owner
  async getTicketOwner(tokenId) {
    try {
      return await this.contract.ownerOf(tokenId);
    } catch (error) {
      console.error('Error getting ticket owner:', error);
      return null;
    }
  }

  // Utility: Convert Wei to Ether
  static weiToEther(wei) {
    return ethers.formatEther(wei);
  }

  // Utility: Convert Ether to Wei
  static etherToWei(ether) {
    return ethers.parseEther(ether.toString());
  }
}