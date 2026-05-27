import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import Login from './Login';
import './index.css';

// Check if we're on login page
const isLoginPage = window.location.pathname.includes('/login');

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isLoginPage ? <Login /> : <App />}
  </React.StrictMode>,
);
