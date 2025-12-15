import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const MyTickets = () => {
  const { wallet, authenticated } = useWallet();
  const { getTotalTickets, getTicket, getTicketOwner, listTicketForResale, getResaleListing } = useContract();
  const [userTickets, setUserTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadUserTickets = async () => {
      if (!wallet) {
        setUserTickets([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        const totalTickets = await getTotalTickets();
        console.log('Total tickets:', totalTickets);
        
        if (totalTickets === 0) {
          setUserTickets([]);
          return;
        }

        const tickets = [];
        
        // Check each ticket to see if user owns it
        for (let tokenId = 1; tokenId <= totalTickets; tokenId++) {
          try {
            const owner = await getTicketOwner(tokenId);
            if (owner && owner.toLowerCase() === wallet.toLowerCase()) {
              const ticket = await getTicket(tokenId);
              if (ticket) {
                tickets.push({
                  tokenId,
                  ...ticket
                });
              }
            }
          } catch (error) {
            console.log(`Error checking ticket ${tokenId}:`, error);
          }
        }

        console.log('User tickets:', tickets);
        setUserTickets(tickets);
      } catch (error) {
        console.error('Error loading user tickets:', error);
        setError('Failed to load your tickets');
      } finally {
        setLoading(false);
      }
    };

    loadUserTickets();
  }, [wallet, getTotalTickets, getTicket, getTicketOwner]);

  const handleListForResale = async (tokenId) => {
    try {
      console.log('Attempting to list ticket for resale:', tokenId);
      console.log('Wallet address:', wallet);
      
      // Get ticket details for debugging
      const ticket = await getTicket(tokenId);
      const owner = await getTicketOwner(tokenId);
      const existingListing = await getResaleListing(tokenId);
      
      console.log('Ticket details:', ticket);
      console.log('Ticket owner:', owner);
      console.log('Current wallet:', wallet);
      console.log('Existing listing:', existingListing);
      
      // Check if user owns the ticket
      if (owner.toLowerCase() !== wallet.toLowerCase()) {
        throw new Error('You do not own this ticket');
      }
      
      // Check if ticket is already listed
      if (existingListing && existingListing.isActive) {
        throw new Error('This ticket is already listed for resale');
      }
      
      // Check if ticket is already used
      if (ticket.isUsed) {
        throw new Error('Cannot list a used ticket for resale');
      }
      
      // Check resale count (max 3 resales typically)
      if (ticket.resaleCount >= 3) {
        throw new Error('This ticket has reached the maximum number of resales');
      }
      
      console.log('Pre-checks passed, calling contract...');
      await listTicketForResale(tokenId);
      
      alert('Ticket listed for resale successfully!');
      // Reload tickets to update status
      window.location.reload();
    } catch (error) {
      console.error('Error listing ticket:', error);
      
      // Provide more specific error messages
      let errorMessage = error.message;
      
      if (error.message.includes('execution reverted')) {
        errorMessage = 'Transaction failed. Possible reasons:\\n' +
          '• You may not own this ticket\\n' +
          '• Ticket may already be listed\\n' +
          '• Ticket may have been used\\n' +
          '• Event may have been cancelled\\n' +
          '• Maximum resales reached';
      } else if (error.code === 4001) {
        errorMessage = 'Transaction cancelled by user';
      } else if (error.message.includes('insufficient funds')) {
        errorMessage = 'Insufficient ETH for gas fees';
      }
      
      alert('Failed to list ticket: ' + errorMessage);
    }
  };

  if (!authenticated) {
    return (
      <div className="page">
        <h1>My Tickets</h1>
        <div className="auth-notice">
          <p>Please login to view your tickets</p>
          <Link to="/login" className="btn">Login</Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="page">
        <h1>My Tickets</h1>
        <div className="loading-spinner">Loading your tickets...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <h1>My Tickets</h1>
        <div className="error-message">
          <p>{error}</p>
          <button className="btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>My Tickets</h1>
      <p>Your NFT tickets stored on the blockchain</p>

      {userTickets.length === 0 ? (
        <div className="empty-state">
          <h3>No Tickets Yet</h3>
          <p>Purchase tickets from events to see them here</p>
          <Link to="/events" className="btn">Browse Events</Link>
        </div>
      ) : (
        <div className="card-grid">
          {userTickets.map((ticket) => (
            <div key={ticket.tokenId} className="card ticket-card">
              <div className="ticket-header">
                <h3>Ticket #{ticket.tokenId}</h3>
                <div className="event-id">Event #{ticket.eventId}</div>
              </div>
              
              <div className="ticket-info">
                <p><strong>Original Price:</strong> {ticket.originalPrice} ETH</p>
                <p><strong>Purchase Date:</strong> {new Date(ticket.purchaseTimestamp * 1000).toLocaleDateString()}</p>
                <p><strong>Resale Count:</strong> {ticket.resaleCount}</p>
                <p><strong>Status:</strong> {ticket.isUsed ? 'Used' : 'Valid'}</p>
              </div>

              <div className="ticket-actions">
                {!ticket.isUsed && (
                  <button 
                    className="btn" 
                    onClick={() => handleListForResale(ticket.tokenId)}
                  >
                    List for Resale
                  </button>
                )}
                <Link to={`/event/${ticket.eventId}`} className="btn">
                  View Event
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyTickets;