import React, { createContext, useContext, useState, useEffect } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';

const WalletContext = createContext();

export const useWallet = () => useContext(WalletContext);

// MetaMask utility functions
const connectMetaMask = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {
      await window.ethereum.request({ method: 'eth_requestAccounts' });
      return true;
    } catch (error) {
      console.error('MetaMask connection failed:', error);
      return false;
    }
  } else {
    alert('MetaMask is not installed. Please install MetaMask to use this application.');
    return false;
  }
};

const getMetaMaskAccount = async () => {
  if (typeof window.ethereum !== 'undefined') {
    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      return accounts[0] || null;
    } catch (error) {
      console.error('Error getting MetaMask account:', error);
      return null;
    }
  }
  return null;
};

export const WalletProvider = ({ children }) => {
  const { user, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const [isVerified, setIsVerified] = useState(false);
  const [pendingWithdrawals, setPendingWithdrawals] = useState("0");
  const [supabaseUser, setSupabaseUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [metaMaskAccount, setMetaMaskAccount] = useState(null);

  // Get the connected wallet address (prioritize MetaMask, then Privy wallets)
  const wallet = metaMaskAccount || (wallets.length > 0 ? wallets[0].address : null);

  // Check for MetaMask connection on load and listen for account changes
  useEffect(() => {
    const checkMetaMask = async () => {
      const account = await getMetaMaskAccount();
      console.log('MetaMask account detected:', account);
      setMetaMaskAccount(account);
    };
    
    checkMetaMask();
    
    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', (accounts) => {
        console.log('MetaMask accounts changed:', accounts);
        setMetaMaskAccount(accounts[0] || null);
      });
      
      window.ethereum.on('chainChanged', () => {
        console.log('MetaMask chain changed, reloading...');
        window.location.reload();
      });
    }
    
    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, []);

  // Handle user authentication and Supabase integration
  useEffect(() => {
    const handleUserAuth = async () => {
      if (authenticated && user) {
        setLoading(true);
        try {
          // Import UserService dynamically to avoid circular imports
          const { UserService } = await import('../services/userService');
          
          // Create or get user from Supabase
          const dbUser = await UserService.createOrGetUser(user);
          setSupabaseUser(dbUser);
          setIsVerified(dbUser.is_verified);
          setPendingWithdrawals("0.025"); // Mock value
          
          // Update last login
          if (user.email?.address) {
            await UserService.updateLastLogin(user.email.address);
          }
          
          console.log('User authenticated and synced with Supabase:', {
            email: user.email?.address,
            walletAddress: dbUser.wallet_address,
            isVerified: dbUser.is_verified
          });
        } catch (error) {
          console.error('Error syncing user with Supabase:', error);
        } finally {
          setLoading(false);
        }
      } else {
        setSupabaseUser(null);
        setIsVerified(false);
        setPendingWithdrawals("0");
      }
    };

    handleUserAuth();
  }, [authenticated, user]);

  // Connect to MetaMask
  const connectToMetaMask = async () => {
    const connected = await connectMetaMask();
    if (connected) {
      const account = await getMetaMaskAccount();
      setMetaMaskAccount(account);
    }
  };

  const handleLogout = async () => {
    setSupabaseUser(null);
    setIsVerified(false);
    setPendingWithdrawals("0");
    setMetaMaskAccount(null);
    await logout();
  };

  return (
    <WalletContext.Provider value={{ 
      wallet, 
      user,
      supabaseUser,
      authenticated,
      connectWallet: login,
      disconnectWallet: handleLogout, 
      connecting: loading,
      error: null,
      isVerified, 
      pendingWithdrawals,
      loading,
      metaMaskAccount,
      connectToMetaMask
    }}>
      {children}
    </WalletContext.Provider>
  );
};