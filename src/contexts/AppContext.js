import React, { createContext, useContext, useState } from 'react';

const AppContext = createContext();

export const useApp = () => useContext(AppContext);

export const AppProvider = ({ children }) => {
  const [events, setEvents] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [resaleListings, setResaleListings] = useState([]);
  const [loading, setLoading] = useState(true);

  return (
    <AppContext.Provider value={{
      events,
      tickets,
      resaleListings,
      loading,
      setEvents,
      setTickets,
      setResaleListings,
      setLoading
    }}>
      {children}
    </AppContext.Provider>
  );
};