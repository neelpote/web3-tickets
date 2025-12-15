import React from 'react';

const About = () => {
  return (
    <div className="page">
      <h1>About Web3 Tickets</h1>
      <p>The future of event ticketing on the blockchain</p>

      <div className="about-content">
        <section>
          <h2>🎟️ What is Web3 Tickets?</h2>
          <p>
            Web3 Tickets is a revolutionary blockchain-based ticketing platform that uses NFT technology 
            to create fraud-proof, transferable event tickets. Each ticket is a unique digital asset 
            stored on the Ethereum blockchain, ensuring authenticity and preventing counterfeiting.
          </p>
        </section>

        <section>
          <h2>🔒 Key Features</h2>
          <ul>
            <li><strong>NFT Tickets:</strong> Each ticket is a unique ERC-721 token on the blockchain</li>
            <li><strong>Fraud Prevention:</strong> Impossible to counterfeit blockchain-based tickets</li>
            <li><strong>Safe Resale:</strong> Built-in marketplace with price limits to prevent scalping</li>
            <li><strong>Automatic Refunds:</strong> Smart contracts handle refunds for cancelled events</li>
            <li><strong>User Verification:</strong> Secure verification system for participants</li>
            <li><strong>Transparent Fees:</strong> 5% platform fee, 95% goes to event organizers</li>
          </ul>
        </section>

        <section>
          <h2>🛡️ Anti-Scalping Protection</h2>
          <p>
            Our smart contract includes built-in protections against ticket scalping:
          </p>
          <ul>
            <li>Maximum 5 tickets per wallet per event</li>
            <li>Organizer-set maximum resale prices</li>
            <li>Transparent resale marketplace</li>
            <li>Automatic royalties to organizers on resales</li>
          </ul>
        </section>

        <section>
          <h2>💰 How It Works</h2>
          <ol>
            <li><strong>Connect Wallet:</strong> Use MetaMask or create an account with email/SMS</li>
            <li><strong>Get Verified:</strong> Complete the verification process to participate</li>
            <li><strong>Browse Events:</strong> Discover events created by verified organizers</li>
            <li><strong>Purchase Tickets:</strong> Buy tickets with ETH - they're minted as NFTs</li>
            <li><strong>Attend or Resell:</strong> Use your ticket or list it on our marketplace</li>
          </ol>
        </section>

        <section>
          <h2>🌐 Technology Stack</h2>
          <ul>
            <li><strong>Blockchain:</strong> Ethereum (Sepolia Testnet for demo)</li>
            <li><strong>Smart Contracts:</strong> Solidity with OpenZeppelin security standards</li>
            <li><strong>Frontend:</strong> React with Web3 integration</li>
            <li><strong>Authentication:</strong> Privy for multi-method login</li>
            <li><strong>Database:</strong> Supabase for user data and metadata</li>
            <li><strong>Wallet:</strong> MetaMask integration for transactions</li>
          </ul>
        </section>

        <section>
          <h2>🎯 Our Mission</h2>
          <p>
            To revolutionize the event ticketing industry by eliminating fraud, reducing scalping, 
            and creating a transparent, fair marketplace for event tickets. We believe blockchain 
            technology can solve the major problems plaguing traditional ticketing systems.
          </p>
        </section>

        <section>
          <h2>📞 Contact & Support</h2>
          <p>
            This is a demonstration platform built for educational purposes. 
            The smart contracts are deployed on Ethereum testnets and should not be used with real funds.
          </p>
          <p>
            For questions about the technology or implementation, please refer to the project documentation.
          </p>
        </section>
      </div>
    </div>
  );
};

export default About;