import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const EventDetails = () => {
  const { id } = useParams();
  const { getEvent, buyTickets, getUserTicketCount } = useContract();
  const { wallet, authenticated } = useWallet();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [userTicketCount, setUserTicketCount] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadEvent = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const eventData = await getEvent(parseInt(id));
        if (!eventData) {
          setError('Event not found');
          return;
        }
        
        setEvent({ ...eventData, id: parseInt(id) });
        
        // Load user's ticket count for this event
        if (wallet) {
          const count = await getUserTicketCount(parseInt(id));
          setUserTicketCount(count);
        }
      } catch (error) {
        console.error('Error loading event:', error);
        setError('Failed to load event details');
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id, getEvent, getUserTicketCount, wallet]);

  const handlePurchase = async () => {
    try {
      setPurchasing(true);
      
      const tokenIds = await buyTickets(event.id, quantity, event.ticketPrice);
      
      alert(`Successfully purchased ${quantity} ticket(s)! Token IDs: ${tokenIds.join(', ')}`);
      
      // Reload event data
      window.location.reload();
    } catch (error) {
      console.error('Purchase error:', error);
      alert('Purchase failed: ' + error.message);
    } finally {
      setPurchasing(false);
    }
  };

  const formatDate = (timestamp) => {
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventStatus = (event) => {
    if (event.isCancelled) return { text: 'Cancelled', class: 'cancelled' };
    if (!event.isActive) return { text: 'Inactive', class: 'inactive' };
    
    const now = Date.now() / 1000;
    if (event.eventDate < now) return { text: 'Expired', class: 'expired' };
    if (event.ticketsSold >= event.totalTickets) return { text: 'Sold Out', class: 'sold-out' };
    
    return { text: 'Active', class: 'active' };
  };

  const canPurchase = () => {
    if (!event || !authenticated) return false;
    
    const status = getEventStatus(event);
    if (status.class !== 'active') return false;
    
    const remainingTickets = event.totalTickets - event.ticketsSold;
    if (remainingTickets <= 0) return false;
    
    const maxPurchase = Math.min(5 - userTicketCount, remainingTickets);
    return maxPurchase > 0;
  };

  const getMaxQuantity = () => {
    if (!event) return 1;
    
    const remainingTickets = event.totalTickets - event.ticketsSold;
    const userLimit = 5 - userTicketCount;
    return Math.min(userLimit, remainingTickets, 5);
  };

  if (loading) {
    return (
      <div className="page">
        <h1>Event Details</h1>
        <div className="loading-spinner">Loading event details...</div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="page">
        <h1>Event Details</h1>
        <div className="error-message">
          <p>{error || 'Event not found'}</p>
          <Link to="/events" className="btn">Back to Events</Link>
        </div>
      </div>
    );
  }

  const status = getEventStatus(event);
  const totalPrice = (parseFloat(event.ticketPrice) * quantity).toFixed(3);

  return (
    <div className="page">
      <div className="event-details-container">
        <div className="event-details-card">
          <div className="event-header">
            <h1>Event #{event.id}</h1>
            <span className={`status ${status.class}`}>{status.text}</span>
          </div>

          <div className="event-details">
            <div className="info-grid">
              <div className="info-item">
                <strong>Date & Time</strong>
                <p>{formatDate(event.eventDate)}</p>
              </div>
              <div className="info-item">
                <strong>Ticket Price</strong>
                <p>{event.ticketPrice} ETH</p>
              </div>
              <div className="info-item">
                <strong>Max Resale Price</strong>
                <p>{event.maxResalePrice} ETH</p>
              </div>
              <div className="info-item">
                <strong>Tickets Available</strong>
                <p>{event.totalTickets - event.ticketsSold} / {event.totalTickets}</p>
              </div>
              <div className="info-item">
                <strong>Organizer</strong>
                <p>{event.organizer.slice(0, 6)}...{event.organizer.slice(-4)}</p>
              </div>
              <div className="info-item">
                <strong>Your Tickets</strong>
                <p>{userTicketCount} / 5 (max per wallet)</p>
              </div>
            </div>
          </div>
        </div>

        <div className="purchase-section">
          <h3>Purchase Tickets</h3>
          
          {!authenticated ? (
            <div className="connect-notice">
              <p>Connect your wallet to purchase tickets</p>
              <Link to="/login" className="btn">Login</Link>
            </div>
          ) : !canPurchase() ? (
            <div className="limit-notice">
              {status.class === 'cancelled' && <p>This event has been cancelled</p>}
              {status.class === 'expired' && <p>This event has already occurred</p>}
              {status.class === 'sold-out' && <p>All tickets have been sold</p>}
              {userTicketCount >= 5 && <p>You have reached the maximum of 5 tickets per wallet</p>}
            </div>
          ) : (
            <div className="purchase-form">
              <div className="quantity-selector">
                <label>Quantity (max {getMaxQuantity()})</label>
                <select 
                  value={quantity} 
                  onChange={(e) => setQuantity(parseInt(e.target.value))}
                >
                  {Array.from({ length: getMaxQuantity() }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>

              <div className="price-summary">
                <div className="price-line">
                  <span>Price per ticket:</span>
                  <span>{event.ticketPrice} ETH</span>
                </div>
                <div className="price-line">
                  <span>Quantity:</span>
                  <span>{quantity}</span>
                </div>
                <div className="price-line total">
                  <span>Total:</span>
                  <span>{totalPrice} ETH</span>
                </div>
              </div>

              <button 
                className="btn" 
                onClick={handlePurchase}
                disabled={purchasing}
              >
                {purchasing ? 'Processing...' : `Buy ${quantity} Ticket${quantity > 1 ? 's' : ''} for ${totalPrice} ETH`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EventDetails;