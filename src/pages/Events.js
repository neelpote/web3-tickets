import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useContract } from '../contexts/ContractContext';

const Events = () => {
  const { getTotalEvents, getEvent } = useContract();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadEvents = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const totalEvents = await getTotalEvents();
        console.log('Total events from blockchain:', totalEvents);
        
        if (totalEvents === 0) {
          setEvents([]);
          return;
        }

        const eventPromises = [];
        for (let i = 0; i < totalEvents; i++) {
          eventPromises.push(getEvent(i));
        }

        const eventResults = await Promise.all(eventPromises);
        const validEvents = eventResults
          .map((event, index) => event ? { ...event, id: index } : null)
          .filter(event => event !== null);

        console.log('Loaded events:', validEvents);
        setEvents(validEvents);
      } catch (error) {
        console.error('Error loading events:', error);
        setError('Failed to load events from blockchain');
      } finally {
        setLoading(false);
      }
    };

    loadEvents();
  }, [getTotalEvents, getEvent]);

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

  if (loading) {
    return (
      <div className="page">
        <h1>Events</h1>
        <div className="loading-spinner">Loading events from blockchain...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <h1>Events</h1>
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
      <h1>Live Events</h1>
      <p>All events are loaded directly from the blockchain</p>

      {events.length === 0 ? (
        <div className="empty-state">
          <h3>No Events Yet</h3>
          <p>Be the first to create an event on the blockchain!</p>
          <Link to="/create-event" className="btn">Create First Event</Link>
        </div>
      ) : (
        <div className="card-grid">
          {events.map((event) => {
            const status = getEventStatus(event);
            return (
              <div key={event.id} className="card">
                <div className="event-header">
                  <h3>Event #{event.id}</h3>
                  <span className={`status ${status.class}`}>{status.text}</span>
                </div>
                
                <div className="event-info">
                  <p><strong>Date:</strong> {formatDate(event.eventDate)}</p>
                  <p><strong>Price:</strong> {event.ticketPrice} ETH</p>
                  <p><strong>Max Resale:</strong> {event.maxResalePrice} ETH</p>
                  <p><strong>Tickets:</strong> {event.ticketsSold}/{event.totalTickets}</p>
                  <p><strong>Organizer:</strong> {event.organizer.slice(0, 6)}...{event.organizer.slice(-4)}</p>
                </div>

                <div className="event-actions">
                  <Link to={`/event/${event.id}`} className="btn">
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Events;