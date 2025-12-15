import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PrivyProvider } from '@privy-io/react-auth';
import { ContractProvider } from './contexts/ContractContext';
import { WalletProvider, useWallet } from './contexts/WalletContext';
import { AppProvider } from './contexts/AppContext';

// Components
import { Navbar, Footer } from './components';

// Pages
import {
  Home,
  Login,
  Events,
  CreateEvent,
  Dashboard,
  MyTickets,
  Marketplace,
  EventDetails,
  About
} from './pages';

// Wrapper to provide wallet context to ContractProvider
const WalletContextWrapper = ({ children }) => {
  const walletContext = useWallet();
  
  return (
    <ContractProvider 
      wallet={walletContext.wallet}
      authenticated={walletContext.authenticated}
      user={walletContext.user}
    >
      {children}
    </ContractProvider>
  );
};

// Main App Content
const AppContent = () => {
  return (
    <WalletProvider>
      <WalletContextWrapper>
        <AppProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/*" element={
                <>
                  <Navbar />
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/events" element={<Events />} />
                    <Route path="/event/:id" element={<EventDetails />} />
                    <Route path="/create-event" element={<CreateEvent />} />
                    <Route path="/marketplace" element={<Marketplace />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/my-tickets" element={<MyTickets />} />
                    <Route path="/about" element={<About />} />
                  </Routes>
                  <Footer />
                </>
              } />
            </Routes>
          </BrowserRouter>
        </AppProvider>
      </WalletContextWrapper>
    </WalletProvider>
  );
};

// Main App Component
const App = () => {
  // Check if we have a valid Privy App ID
  const privyAppId = process.env.REACT_APP_PRIVY_APP_ID || "your-privy-app-id";
  const hasValidPrivyId = privyAppId && privyAppId !== "your-privy-app-id" && privyAppId.length > 10;

  // If no valid Privy App ID, show setup instructions
  if (!hasValidPrivyId) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'var(--bg-cream)',
        color: 'var(--text-black)',
        padding: '2rem',
        fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif'
      }}>
        <div style={{
          maxWidth: '800px',
          margin: '0 auto',
          textAlign: 'center'
        }}>
          <h1 style={{
            fontSize: '3rem',
            color: 'var(--text-black)',
            marginBottom: '2rem'
          }}>
            🎟️ Web3 Tickets Setup Required
          </h1>
          
          <div style={{
            background: 'var(--bg-card-white)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '24px',
            padding: '3rem',
            marginBottom: '2rem'
          }}>
            <h2 style={{ color: 'var(--text-black)', marginBottom: '1.5rem' }}>
              Privy Setup Required
            </h2>
            
            <p style={{ fontSize: '1.2rem', marginBottom: '2rem', lineHeight: '1.6' }}>
              To use the authentication features, you need to set up Privy:
            </p>
            
            <div style={{ textAlign: 'left', marginBottom: '2rem' }}>
              <h3 style={{ color: 'var(--text-black)', marginBottom: '1rem' }}>Quick Setup Steps:</h3>
              <ol style={{ fontSize: '1.1rem', lineHeight: '1.8' }}>
                <li>Go to <a href="https://dashboard.privy.io" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-black)' }}>https://dashboard.privy.io</a></li>
                <li>Create a free account and new app</li>
                <li>Copy your App ID from the dashboard</li>
                <li>Create a <code style={{ background: 'rgba(0, 0, 0, 0.05)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>.env</code> file in your project root</li>
                <li>Add: <code style={{ background: 'rgba(0, 0, 0, 0.05)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>REACT_APP_PRIVY_APP_ID=your_app_id_here</code></li>
                <li>Restart the development server</li>
              </ol>
            </div>
            
            <button 
              onClick={() => window.location.reload()} 
              style={{
                background: 'var(--btn-black)',
                border: 'none',
                color: 'white',
                padding: '1rem 2rem',
                borderRadius: '9999px',
                fontSize: '1.1rem',
                fontWeight: '600',
                cursor: 'pointer',
                fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif'
              }}
            >
              Reload After Setup
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <PrivyProvider
      appId={privyAppId}
      config={{
        loginMethods: ['wallet', 'email', 'sms'],
        appearance: {
          theme: 'light',
          accentColor: '#000000',
          logo: '🎟️'
        },
        embeddedWallets: {
          createOnLogin: 'users-without-wallets'
        }
      }}
    >
      <AppContent />
    </PrivyProvider>
  );
};

export default App;