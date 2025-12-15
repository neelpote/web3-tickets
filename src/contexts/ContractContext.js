import React, { createContext, useContext, useState, useEffect } from 'react';
import { ContractService } from '../services/contractService';
// Import useWallet from the context - will be passed as props

const ContractContext = createContext();

export const useContract = () => {
  const context = useContext(ContractContext);
  if (!context) {
    throw new Error('useContract must be used within a ContractProvider');
  }
  return context;
};

export const ContractProvider = ({ children, wallet, authenticated, user }) => {
  const [contractService, setContractService] = useState(null);
  const [isContractReady, setIsContractReady] = useState(false);
  const [contractError, setContractError] = useState(null);
  const [isVerified, setIsVerified] = useState(false);
  const [pendingWithdrawals, setPendingWithdrawals] = useState('0');

  // Initialize contract when wallet is connected
  useEffect(() => {
    const initializeContract = async () => {
      try {
        setContractError(null);
        const service = new ContractService();
        
        // Initialize with wallet provider if available
        let walletProvider = null;
        if (window.ethereum && authenticated) {
          walletProvider = window.ethereum;
        }
        
        const initialized = await service.initialize(walletProvider);
        
        if (initialized) {
          setContractService(service);
          setIsContractReady(true);
          
          // Check user verification status if wallet is connected
          if (wallet) {
            const verified = await service.isUserVerified(wallet);
            setIsVerified(verified);
            
            // Get pending withdrawals
            const pending = await service.getPendingWithdrawals(wallet);
            setPendingWithdrawals(pending);
          }
        } else {
          setContractError('Failed to initialize contract');
        }
      } catch (error) {
        console.error('Contract initialization error:', error);
        setContractError(error.message);
      }
    };

    initializeContract();
  }, [wallet, authenticated]);

  // Update verification status when wallet changes
  useEffect(() => {
    const checkVerification = async () => {
      if (contractService && wallet) {
        try {
          const verified = await contractService.isUserVerified(wallet);
          setIsVerified(verified);
          
          const pending = await contractService.getPendingWithdrawals(wallet);
          setPendingWithdrawals(pending);
        } catch (error) {
          console.error('Error checking verification:', error);
        }
      }
    };

    if (isContractReady) {
      checkVerification();
    }
  }, [contractService, wallet, isContractReady]);

  // Contract interaction methods
  const createEvent = async (eventData) => {
    console.log('CreateEvent called with:', {
      contractService: !!contractService,
      isVerified,
      wallet,
      eventData
    });

    if (!contractService) {
      throw new Error('Contract service not ready. Please refresh the page and try again.');
    }

    // Note: Verification is no longer required for creating events

    try {
      console.log('Creating event on blockchain...');
      const eventId = await contractService.createEvent(
        eventData.ticketPrice,
        eventData.totalTickets,
        new Date(eventData.eventDate),
        eventData.maxResalePrice
      );
      
      console.log('Event created successfully with ID:', eventId);
      return eventId;
    } catch (error) {
      console.error('Error creating event:', error);
      throw error;
    }
  };

  const buyTickets = async (eventId, quantity, ticketPrice) => {
    if (!contractService) {
      throw new Error('Contract not ready');
    }

    try {
      const tokenIds = await contractService.buyTickets(eventId, quantity, ticketPrice);
      
      // Update pending withdrawals after purchase
      const pending = await contractService.getPendingWithdrawals(wallet);
      setPendingWithdrawals(pending);
      
      return tokenIds;
    } catch (error) {
      console.error('Error buying tickets:', error);
      throw error;
    }
  };

  const listTicketForResale = async (tokenId) => {
    if (!contractService) {
      throw new Error('Contract not ready');
    }

    try {
      await contractService.listTicket(tokenId);
      return true;
    } catch (error) {
      console.error('Error listing ticket:', error);
      throw error;
    }
  };

  const buyResaleTicket = async (tokenId, price) => {
    if (!contractService) {
      throw new Error('Contract not ready');
    }

    try {
      await contractService.buyResaleTicket(tokenId, price);
      
      // Update pending withdrawals after purchase
      const pending = await contractService.getPendingWithdrawals(wallet);
      setPendingWithdrawals(pending);
      
      return true;
    } catch (error) {
      console.error('Error buying resale ticket:', error);
      throw error;
    }
  };

  const withdrawFunds = async () => {
    if (!contractService) {
      throw new Error('Contract not ready');
    }

    try {
      await contractService.withdraw();
      
      // Update pending withdrawals after withdrawal
      setPendingWithdrawals('0');
      
      return true;
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      throw error;
    }
  };

  const cancelEvent = async (eventId) => {
    if (!contractService) {
      throw new Error('Contract not ready');
    }

    try {
      await contractService.cancelEvent(eventId);
      return true;
    } catch (error) {
      console.error('Error cancelling event:', error);
      throw error;
    }
  };

  const claimRefund = async (tokenId) => {
    if (!contractService) {
      throw new Error('Contract not ready');
    }

    try {
      await contractService.claimRefund(tokenId);
      
      // Update pending withdrawals after refund
      const pending = await contractService.getPendingWithdrawals(wallet);
      setPendingWithdrawals(pending);
      
      return true;
    } catch (error) {
      console.error('Error claiming refund:', error);
      throw error;
    }
  };

  // Get contract data
  const getEvent = async (eventId) => {
    if (!contractService) return null;
    return await contractService.getEvent(eventId);
  };

  const getTicket = async (tokenId) => {
    if (!contractService) return null;
    return await contractService.getTicket(tokenId);
  };

  const getResaleListing = async (tokenId) => {
    if (!contractService) return null;
    return await contractService.getResaleListing(tokenId);
  };

  const getUserTicketCount = async (eventId) => {
    if (!contractService || !wallet) return 0;
    return await contractService.getUserTicketCount(wallet, eventId);
  };

  const getTotalEvents = async () => {
    if (!contractService) return 0;
    return await contractService.getTotalEvents();
  };

  const getTotalTickets = async () => {
    if (!contractService) return 0;
    return await contractService.getTotalTickets();
  };

  const getTicketOwner = async (tokenId) => {
    if (!contractService) return null;
    return await contractService.getTicketOwner(tokenId);
  };

  const refreshVerificationStatus = async () => {
    if (contractService && wallet) {
      try {
        console.log('Refreshing verification status for:', wallet);
        const verified = await contractService.isUserVerified(wallet);
        console.log('Verification status:', verified);
        setIsVerified(verified);
        return verified;
      } catch (error) {
        console.error('Error refreshing verification status:', error);
        return false;
      }
    }
    return false;
  };

  const value = {
    // State
    contractService,
    isContractReady,
    contractError,
    isVerified,
    pendingWithdrawals,

    // Actions
    createEvent,
    buyTickets,
    listTicketForResale,
    buyResaleTicket,
    withdrawFunds,
    cancelEvent,
    claimRefund,

    // Getters
    getEvent,
    getTicket,
    getResaleListing,
    getUserTicketCount,
    getTotalEvents,
    getTotalTickets,
    getTicketOwner,
    refreshVerificationStatus,

    // Utils
    weiToEther: ContractService.weiToEther,
    etherToWei: ContractService.etherToWei
  };

  return (
    <ContractContext.Provider value={value}>
      {children}
    </ContractContext.Provider>
  );
};