import React, { createContext, useContext, useState } from 'react';
import Notification from '../components/Notification';
import ErrorNotification from '../components/ErrorNotification';

const NotificationContext = createContext();

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within NotificationProvider');
  }
  return context;
};

export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);
  const [errorNotification, setErrorNotification] = useState(null);

  const showNotification = (message, type = 'info', duration = 4000) => {
    setNotification({ message, type, duration });
  };

  const hideNotification = () => {
    setNotification(null);
  };

  const showError = (message, details = null, autoClose = 5000) => {
    setErrorNotification({ 
      message, 
      details,
      type: 'error',
      autoClose 
    });
  };

  const hideError = () => {
    setErrorNotification(null);
  };

  const notify = {
    success: (message, duration) => showNotification(message, 'success', duration),
    error: (message, duration) => showNotification(message, 'error', duration),
    warning: (message, duration) => showNotification(message, 'warning', duration),
    info: (message, duration) => showNotification(message, 'info', duration),
    showError: (message, details) => showError(message, details),
    hideError: hideError,
  };

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      {notification && (
        <Notification
          type={notification.type}
          message={notification.message}
          duration={notification.duration}
          onClose={hideNotification}
        />
      )}
      {errorNotification && (
        <ErrorNotification
          error={errorNotification}
          onClose={hideError}
          autoClose={errorNotification.autoClose}
        />
      )}
    </NotificationContext.Provider>
  );
};
