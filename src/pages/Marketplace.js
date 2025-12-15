import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const Marketplace = () => {
  const { getTotalTickets, getTicket, getResaleListing, getTicketOwner } = useContract();
  const { wallet, authenticated } = useWallet();
  const [resaleListings, setResaleListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadResaleListings = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const totalTickets = await getTotalTickets();
        console.log('Total tickets:', totalTickets);
        
        if (totalTickets === 0) {
          setResaleListings([]);
          return;
        }

        const listings = [];
        
        // Check each ticket for active resale listings
        for (let tokenId = 1; tokenId <= totalTickets; tokenId++) {
          try {
            const listing = await getResaleListing(tokenId);
            if (listing && listing.isActive) {
              const ticket = await getTicket(tokenId);
              const owner = await getTicketOwner(tokenId);
              
              if (ticket && owner) {
                listings.push({
                  tokenId,
                  ...listing,
                  ...ticket,
                  currentOwner: owner
                });
              }
            }
          } catch (error) {
            console.log(`No listing for token ${tokenId}`);
          }
        }

        console.log('Active resale listings:', listings);
        setResaleListings(listings);
      } catch (error) {
        console.error('Error loading resale listings:', error);
        setError('Failed to load marketplace data');
      } finally {
        setLoading(false);
      }
    };

    loadResaleListings();
  }, [getTotalTickets, getTicket, getResaleListing, getTicketOwner]);

  if (loading) {
    return (
      <div className="page">
        <h1>Marketplace</h1>
        <div className="loading-spinner">Loading resale listings...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <h1>Marketplace</h1>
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
      <h1>Ticket Marketplace</h1>
      <p>Buy tickets from other users at fair resale prices</p>

      {!authenticated && (
        <div className="connect-notice">
          <p>Connect your wallet to purchase resale tickets</p>
          <Link to="/login" className="btn">Login</Link>
        </div>
      )}

      {resaleListings.length === 0 ? (
        <div className="empty-state">
          <h3>No Tickets for Resale</h3>
          <p>Check back later for resale opportunities</p>
          <Link to="/events" className="btn">Browse Events</Link>
        </div>
      ) : (
        <div className="card-grid">
          {resaleListings.map((listing) => (
            <div key={listing.tokenId} className="card resale-card">
              <div className="resale-header">
                <h3>Ticket #{listing.tokenId}</h3>
                <div className="resale-price">{listing.price} ETH</div>
              </div>
              
              <div className="resale-info">
                <p><strong>Event ID:</strong> {listing.eventId}</p>
                <p><strong>Original Price:</strong> {listing.originalPrice} ETH</p>
                <p><strong>Resale Count:</strong> {listing.resaleCount}</p>
                <p><strong>Seller:</strong> {listing.seller.slice(0, 6)}...{listing.seller.slice(-4)}</p>
              </div>

              {authenticated && wallet && wallet.toLowerCase() === listing.seller.toLowerCase() ? (
                <div className="own-listing-notice">
                  <p>This is your listing</p>
                </div>
              ) : (
                <div className="resale-actions">
                  <button className="btn">
                    Buy for {listing.price} ETH
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Marketplace;