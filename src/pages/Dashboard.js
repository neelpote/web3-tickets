import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const Dashboard = () => {
  const { user, wallet, isVerified, pendingWithdrawals, supabaseUser } = useWallet();
  const { withdrawFunds } = useContract();
  const [privateKey, setPrivateKey] = useState(null);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleWithdraw = async () => {
    try {
      setLoading(true);
      await withdrawFunds();
      alert('Withdrawal successful!');
    } catch (error) {
      console.error('Withdrawal error:', error);
      alert('Withdrawal failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadPrivateKey = async () => {
    if (!user?.email?.address) return;
    
    try {
      const { UserService } = await import('../services/userService');
      const key = await UserService.getUserPrivateKey(user.email.address);
      setPrivateKey(key);
    } catch (error) {
      console.error('Error loading private key:', error);
    }
  };

  useEffect(() => {
    if (user?.email?.address) {
      loadPrivateKey();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="page">
        <h1>Dashboard</h1>
        <div className="auth-notice">
          <p>Please login to view your dashboard</p>
          <Link to="/login" className="btn">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>User Dashboard</h1>
      <p>Manage your account and view your Web3 wallet information</p>

      <div className="dashboard-grid">
        {/* User Info Card */}
        <div className="dashboard-card">
          <h3>Account Information</h3>
          <div className="user-info">
            <p><strong>Email:</strong> {user.email?.address || 'Not provided'}</p>
            <p><strong>User ID:</strong> {user.id}</p>
            <p><strong>Verification Status:</strong> 
              <span className={`verification-badge ${isVerified ? 'verified' : 'pending'}`}>
                {isVerified ? '✅ Verified' : '⏳ Pending'}
              </span>
            </p>
            <p><strong>Account Created:</strong> {new Date(user.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        {/* Wallet Info Card */}
        <div className="dashboard-card">
          <h3>Wallet Information</h3>
          <div className="wallet-info">
            <p><strong>Wallet Address:</strong></p>
            <div className="address">{wallet || 'Not connected'}</div>
            
            {supabaseUser && (
              <>
                <p><strong>Public Key:</strong></p>
                <div className="address">{supabaseUser.public_key}</div>
              </>
            )}
            
            <p><strong>Pending Withdrawals:</strong> {pendingWithdrawals} ETH</p>
            
            {parseFloat(pendingWithdrawals) > 0 && (
              <button 
                className="btn" 
                onClick={handleWithdraw}
                disabled={loading}
              >
                {loading ? 'Withdrawing...' : 'Withdraw Funds'}
              </button>
            )}
          </div>
        </div>

        {/* Private Key Card */}
        <div className="dashboard-card">
          <h3>Private Key Management</h3>
          <div className="private-key-section">
            <div className="warning-box">
              <p><strong>⚠️ Security Warning:</strong> Never share your private key with anyone. Store it securely offline.</p>
            </div>
            
            <button 
              className="btn" 
              onClick={() => setShowPrivateKey(!showPrivateKey)}
            >
              {showPrivateKey ? 'Hide Private Key' : 'Show Private Key'}
            </button>
            
            {showPrivateKey && privateKey && (
              <div className="private-key-display">
                <p><strong>Private Key:</strong></p>
                <div className="address">{privateKey}</div>
                <p className="security-note">
                  This key is encrypted in our database and only you can decrypt it.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions Card */}
        <div className="dashboard-card">
          <h3>Quick Actions</h3>
          <div className="quick-actions">
            <Link to="/events" className="btn">Browse Events</Link>
            <Link to="/create-event" className="btn">Create Event</Link>
            <Link to="/my-tickets" className="btn">My Tickets</Link>
            <Link to="/marketplace" className="btn">Marketplace</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;