import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ErrorPage from './ErrorPage';

const ErrorDisplay = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const errorState = location.state?.error;

  useEffect(() => {
    // If no error state, redirect to dashboard
    if (!errorState) {
      navigate('/dashboard');
    }
  }, [errorState, navigate]);

  if (!errorState) {
    return null;
  }

  return (
    <ErrorPage
      statusCode={errorState.statusCode || 500}
      title={errorState.title}
      message={errorState.message}
      details={errorState.details}
      showDetails={process.env.NODE_ENV === 'development'}
    />
  );
};

export default ErrorDisplay;
