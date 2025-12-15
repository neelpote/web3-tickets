import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const Home = () => {
  const { authenticated, metaMaskAccount } = useWallet();
  const { getTotalEvents, getTotalTickets } = useContract();
  const [stats, setStats] = useState({ events: 0, tickets: 0 });
  
  useEffect(() => {
    const loadStats = async () => {
      try {
        const totalEvents = await getTotalEvents();
        const totalTickets = await getTotalTickets();
        setStats({ events: totalEvents, tickets: totalTickets });
      } catch (error) {
        console.error('Error loading stats:', error);
      }
    };
    
    loadStats();
  }, [getTotalEvents, getTotalTickets]);
  
  return (
    <div className="page home">
      <h1>Web3 NFT Ticketing System</h1>
      <p>Secure, transparent, and fraud-proof event ticketing on the blockchain.</p>
      
      {!authenticated && (
        <div className="cta-section">
          <p className="cta-text">Join the future of event ticketing with blockchain technology</p>
          <div className="cta-buttons">
            <Link to="/login" className="btn cta-btn primary">Get Started</Link>
            <Link to="/events" className="btn cta-btn secondary">Browse Events</Link>
          </div>
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Events</h3>
          <p className="stat-number">{stats.events}</p>
        </div>
        <div className="stat-card">
          <h3>Total Tickets</h3>
          <p className="stat-number">{stats.tickets}</p>
        </div>
        <div className="stat-card">
          <h3>Blockchain</h3>
          <p className="stat-number">Live</p>
        </div>
      </div>

      <section className="featured">
        <h2>Platform Features</h2>
        <div className="card-grid">
          <div className="card">
            <h3>🔒 Secure NFT Tickets</h3>
            <p>Each ticket is a unique NFT, preventing fraud and counterfeiting.</p>
          </div>
          <div className="card">
            <h3>🔄 Resale Marketplace</h3>
            <p>Safely resell tickets with built-in price limits and royalties.</p>
          </div>
          <div className="card">
            <h3>🛡️ Anti-Scalping Protection</h3>
            <p>Smart contract limits of 5 tickets per wallet per event.</p>
          </div>
          <div className="card">
            <h3>💰 Automatic Refunds</h3>
            <p>Get refunds automatically if events are cancelled.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;