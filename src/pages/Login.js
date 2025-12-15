import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { usePrivy } from '@privy-io/react-auth';

const Login = () => {
  const { login, authenticated } = usePrivy();
  const navigate = useNavigate();

  useEffect(() => {
    if (authenticated) {
      navigate('/');
    }
  }, [authenticated, navigate]);

  if (authenticated) {
    return null;
  }

  return (
    <div className="landing-page">
      <div className="landing-info">
        <div className="info-content">
          <div className="brand-section">
            <h1 className="brand-title">
              <span className="brand-icon">🎟️</span>
              Web3 Tickets
            </h1>
            <p className="brand-tagline">
              The Future of Event Ticketing on Blockchain
            </p>
          </div>

          <div className="features-showcase">
            <h2>Why Choose Web3 Tickets?</h2>
            
            <div className="showcase-feature">
              <div className="showcase-icon">🔒</div>
              <div className="showcase-content">
                <h3>Fraud-Proof NFT Tickets</h3>
                <p>Each ticket is a unique NFT on the blockchain, making counterfeiting impossible.</p>
              </div>
            </div>

            <div className="showcase-feature">
              <div className="showcase-icon">🔄</div>
              <div className="showcase-content">
                <h3>Safe Resale Marketplace</h3>
                <p>Resell your tickets safely with built-in price limits and automatic royalties.</p>
              </div>
            </div>

            <div className="showcase-feature">
              <div className="showcase-icon">🛡️</div>
              <div className="showcase-content">
                <h3>Anti-Scalping Protection</h3>
                <p>Smart contract limits prevent scalping with maximum 5 tickets per wallet.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="landing-auth">
        <div className="auth-container">
          <div className="back-link">
            <Link to="/" className="back-btn">
              ← Back to Home
            </Link>
          </div>
          
          <div className="auth-header">
            <h2>Welcome Back</h2>
            <p>Sign in to access your tickets and create events</p>
          </div>

          <div className="auth-card">
            <div className="auth-methods">
              <h3>Choose Your Login Method</h3>
              
              <button className="auth-btn primary" onClick={login}>
                <span className="auth-btn-icon">🔐</span>
                <div className="auth-btn-content">
                  <div className="auth-btn-title">Connect Wallet or Email</div>
                  <div className="auth-btn-subtitle">Secure authentication with multiple options</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;