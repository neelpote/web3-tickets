# 🎟️ Web3 Tickets - NFT Ticketing Platform

A modern, decentralized ticketing platform built with React and Ethereum smart contracts. Features fraud-proof NFT tickets, anti-scalping protection, and a built-in resale marketplace.

![Web3 Tickets](https://img.shields.io/badge/Web3-Tickets-success)
![React](https://img.shields.io/badge/React-18.x-blue)
![Ethereum](https://img.shields.io/badge/Ethereum-Blockchain-purple)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- 🎟️ **NFT Tickets** - Each ticket is a unique ERC-721 token
- 🔒 **Fraud Prevention** - Blockchain-based authenticity
- 🔄 **Resale Marketplace** - Safe secondary market with price limits
- 🛡️ **Anti-Scalping** - Maximum 5 tickets per wallet per event
- 💰 **Automatic Refunds** - Smart contract handles cancelled events
- 🎨 **Modern UI** - Clean cream and black design

## Tech Stack

- **Frontend**: React, Privy Auth, Web3 Integration
- **Blockchain**: Ethereum, Solidity Smart Contracts
- **Database**: Supabase
- **Styling**: Custom CSS with Klack theme

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ and npm
- MetaMask browser extension
- Git

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/YOUR_USERNAME/web3-tickets.git
   cd web3-tickets
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Set Up Environment Variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your configuration:
   ```env
   REACT_APP_PRIVY_APP_ID=your_privy_app_id_here
   REACT_APP_CONTRACT_ADDRESS=your_contract_address
   REACT_APP_RPC_URL=your_rpc_url
   REACT_APP_CHAIN_ID=your_chain_id
   REACT_APP_SUPABASE_URL=your_supabase_url
   REACT_APP_SUPABASE_ANON_KEY=your_supabase_key
   ```

4. **Start Development Server**
   ```bash
   npm start
   ```

5. **Deploy Smart Contract** (Optional - for local development)
   ```bash
   npx hardhat node
   npx hardhat run scripts/deploy.js --network localhost
   ```

### 🔧 Setup Services

#### Privy Authentication
1. Go to [Privy Dashboard](https://dashboard.privy.io)
2. Create a new app
3. Copy your App ID to `.env`

#### Supabase Database
1. Create a [Supabase](https://supabase.com) project
2. Copy URL and anon key to `.env`
3. Run the SQL schema from `supabase-schema.sql` (if available)

## Project Structure

```
src/
├── App.jsx                  # Main application router
├── index.js                 # React entry point
├── index.css                # Base styles
├── klack-theme.css          # Custom theme (cream & black)
├── components/              # Reusable UI components
│   ├── Navbar.js           # Navigation component
│   ├── Footer.js           # Footer component
│   └── index.js            # Component exports
├── pages/                   # Page components
│   ├── Home.js             # Landing page
│   ├── Login.js            # Authentication page
│   ├── Events.js           # Events listing
│   ├── CreateEvent.js      # Event creation form
│   ├── EventDetails.js     # Individual event page
│   ├── Dashboard.js        # User dashboard
│   ├── MyTickets.js        # User's tickets
│   ├── Marketplace.js      # Resale marketplace
│   ├── About.js            # About page
│   └── index.js            # Page exports
├── contexts/                # React contexts
│   ├── WalletContext.js    # Wallet & auth state
│   ├── AppContext.js       # Global app state
│   └── ContractContext.js  # Smart contract integration
├── services/                # Business logic
│   ├── contractService.js  # Blockchain interactions
│   ├── userService.js      # User management
│   └── walletService.js    # Wallet utilities
└── lib/
    └── supabase.js         # Database configuration
```

## Environment Variables

```env
REACT_APP_PRIVY_APP_ID=your_privy_app_id
REACT_APP_CONTRACT_ADDRESS=deployed_contract_address
REACT_APP_RPC_URL=your_rpc_url
REACT_APP_CHAIN_ID=network_chain_id
REACT_APP_SUPABASE_URL=your_supabase_url
REACT_APP_SUPABASE_ANON_KEY=your_supabase_key
```

## 🎨 Screenshots
<img width="1268" height="902" alt="Screenshot 2025-12-15 at 2 36 54 PM" src="https://github.com/user-attachments/assets/72b58759-950d-4f23-a058-cb2ddad1c7a2" />



<img width="1272" height="868" alt="Screenshot 2025-12-15 at 2 35 12 PM" src="https://github.com/user-attachments/assets/5d706639-e740-408f-aa4f-45f1a57726a6" />


<img width="1269" height="871" alt="Screenshot 2025-12-15 at 2 35 33 PM" src="https://github.com/user-attachments/assets/36e4428c-5c87-4ec7-b3b0-1a8f06c2a628" />


<img width="1276" height="905" alt="Screenshot 2025-12-15 at 2 35 50 PM" src="https://github.com/user-attachments/assets/e96581b1-6638-45c6-ab61-8403d8589ca5" />


<img width="1280" height="903" alt="Screenshot 2025-12-15 at 2 36 40 PM" src="https://github.com/user-attachments/assets/2e4eb6b3-47f9-4c33-9607-188953599e85" />

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 🚀 Deployment

### Frontend Deployment (Vercel/Netlify)
1. Build the project: `npm run build`
2. Deploy the `build` folder to your hosting service
3. Set environment variables in your hosting dashboard

### Smart Contract Deployment
```bash
# Deploy to Sepolia testnet
npx hardhat run scripts/deploy.js --network sepolia

# Verify contract on Etherscan
npx hardhat verify --network sepolia DEPLOYED_CONTRACT_ADDRESS
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m 'Add amazing feature'`
4. Push to the branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [OpenZeppelin](https://openzeppelin.com/) for secure smart contract libraries
- [Privy](https://privy.io/) for seamless Web3 authentication
- [Supabase](https://supabase.com/) for backend infrastructure
- [React](https://reactjs.org/) for the frontend framework

## 📞 Support

If you have any questions or need help, please:
- Open an issue on GitHub
- Check the documentation
- Join our community discussions

