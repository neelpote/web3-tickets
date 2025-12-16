import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const Navbar = () => {
  const { user, authenticated, disconnectWallet, metaMaskAccount, connectToMetaMask } = useWallet();
  const { isContractReady } = useContract();

  const handleAddNetwork = async () => {
    try {
      const { ContractService } = await import('../services/contractService');
      await ContractService.addNetwork();
      const chainId = process.env.REACT_APP_CHAIN_ID;
      const networkName = chainId === '31337' ? 'Hardhat Localhost' : 'Sepolia Testnet';
      alert(`${networkName} network added to MetaMask! Please refresh the page.`);
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error) {
      console.error('Failed to add network:', error);
      const chainId = process.env.REACT_APP_CHAIN_ID;
      const networkName = chainId === '31337' ? 'Hardhat Localhost' : 'Sepolia Testnet';
      const rpcUrl = process.env.REACT_APP_RPC_URL;
      alert(`Failed to add network. Please add manually:\\n\\nNetwork Name: ${networkName}\\nRPC URL: ${rpcUrl}\\nChain ID: ${chainId}\\nCurrency Symbol: ETH`);
    }
  };



  return (
    <nav className="navbar">
      <div className="container">
        <Link to="/" className="logo">
          🎟 Web3 Tickets
        </Link>
        <div className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/events">Events</Link>
          {authenticated && <Link to="/create-event">Create Event</Link>}
          <Link to="/marketplace">Marketplace</Link>
          {authenticated && <Link to="/dashboard">Dashboard</Link>}
          <Link to="/my-tickets">My Tickets</Link>
          
          {!metaMaskAccount && (
            <button className="btn metamask-btn" onClick={connectToMetaMask}>
              🦊 Connect MetaMask
            </button>
          )}
          
          {metaMaskAccount && !isContractReady && (
            <button className="btn network-btn" onClick={handleAddNetwork}>
              🌐 Add Network
            </button>
          )}
          
          {authenticated ? (
            <div className="wallet-container">
              <div className="wallet-info">
                {user?.email?.address && (
                  <span className="email-badge">📧 {user.email.address}</span>
                )}
              </div>
              <button className="btn-disconnect" onClick={disconnectWallet}>✕</button>
            </div>
          ) : (
            <Link to="/login" className="btn">
              Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;