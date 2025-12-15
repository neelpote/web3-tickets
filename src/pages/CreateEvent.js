import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWallet } from '../contexts/WalletContext';
import { useContract } from '../contexts/ContractContext';

const CreateEvent = () => {
  const { authenticated } = useWallet();
  const { createEvent, isContractReady, contractService } = useContract();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    eventName: '',
    eventDate: '',
    eventTime: '',
    ticketPrice: '',
    totalTickets: '',
    maxResalePrice: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Validation
      if (!authenticated) {
        throw new Error('Please login first');
      }

      if (!contractService) {
        throw new Error('Contract service not ready. Please refresh the page and try again.');
      }

      // Combine date and time
      const eventDateTime = new Date(`${formData.eventDate}T${formData.eventTime}`);
      if (eventDateTime <= new Date()) {
        throw new Error('Event date must be in the future');
      }

      // Validate prices
      const ticketPrice = parseFloat(formData.ticketPrice);
      const maxResalePrice = parseFloat(formData.maxResalePrice);
      
      if (ticketPrice <= 0) {
        throw new Error('Ticket price must be greater than 0');
      }
      
      if (maxResalePrice <= ticketPrice) {
        throw new Error('Max resale price must be greater than ticket price');
      }

      const totalTickets = parseInt(formData.totalTickets);
      if (totalTickets <= 0 || totalTickets > 1000) {
        throw new Error('Total tickets must be between 1 and 1000');
      }

      console.log('Creating event with data:', {
        ticketPrice,
        totalTickets,
        eventDate: eventDateTime,
        maxResalePrice
      });

      // Create event on blockchain
      const eventId = await createEvent({
        ticketPrice,
        totalTickets,
        eventDate: eventDateTime,
        maxResalePrice
      });

      console.log('Event created successfully with ID:', eventId);
      
      // Reset form
      setFormData({
        eventName: '',
        eventDate: '',
        eventTime: '',
        ticketPrice: '',
        totalTickets: '',
        maxResalePrice: ''
      });

      // Navigate to events page
      navigate('/events');
      
    } catch (error) {
      console.error('Error creating event:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
    return (
      <div className="page">
        <h1>Create Event</h1>
        <div className="auth-notice">
          <p>Please login to create events</p>
          <Link to="/login" className="btn">Login</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Create New Event</h1>
      <p>Create a blockchain-based event with NFT tickets</p>

      <div className="form">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Event Name (for reference)</label>
            <input
              type="text"
              name="eventName"
              value={formData.eventName}
              onChange={handleInputChange}
              placeholder="e.g., Blockchain Conference 2025"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Event Date</label>
              <input
                type="date"
                name="eventDate"
                value={formData.eventDate}
                onChange={handleInputChange}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            <div className="form-group">
              <label>Event Time</label>
              <input
                type="time"
                name="eventTime"
                value={formData.eventTime}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Ticket Price (ETH)</label>
              <input
                type="number"
                name="ticketPrice"
                value={formData.ticketPrice}
                onChange={handleInputChange}
                step="0.001"
                min="0.001"
                placeholder="0.05"
                required
              />
            </div>
            <div className="form-group">
              <label>Max Resale Price (ETH)</label>
              <input
                type="number"
                name="maxResalePrice"
                value={formData.maxResalePrice}
                onChange={handleInputChange}
                step="0.001"
                min="0.001"
                placeholder="0.08"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Total Tickets</label>
            <input
              type="number"
              name="totalTickets"
              value={formData.totalTickets}
              onChange={handleInputChange}
              min="1"
              max="1000"
              placeholder="100"
              required
            />
          </div>

          {error && (
            <div className="error-message">
              <p>{error}</p>
            </div>
          )}

          <button 
            type="submit" 
            className="btn" 
            disabled={loading || !isContractReady}
          >
            {loading ? 'Creating Event...' : 'Create Event on Blockchain'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateEvent;