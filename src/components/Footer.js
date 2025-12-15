import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => (
  <footer className="footer">
    <div className="footer-container">
      <div className="footer-section">
        <h3 className="footer-logo">🎟 Web3 Tickets</h3>
        <p className="footer-desc">Decentralized ticketing for the future of events</p>
      </div>
      
      <div className="footer-section">
        <h4>Platform</h4>
        <Link to="/events">Browse Events</Link>
        <Link to="/marketplace">Marketplace</Link>
        <Link to="/my-tickets">My Tickets</Link>
      </div>
      
      <div className="footer-section">
        <h4>Resources</h4>
        <Link to="/about">About Us</Link>
        <a href="#">Help Center</a>
        <a href="#">Terms of Service</a>
      </div>
    </div>
    
    <div className="footer-bottom">
      <p>© 2025 Web3 Tickets. Built on blockchain technology.</p>
    </div>
  </footer>
);

export default Footer;