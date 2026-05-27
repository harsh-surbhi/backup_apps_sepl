import React from 'react';
import ReactDOM from 'react-dom/client';
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import './index.css';
import App from './App';
import { msalConfig } from './config/msal';

const msalInstance = new PublicClientApplication(msalConfig);

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

async function bootstrap() {
  await msalInstance.initialize();

  root.render(
    <React.StrictMode>
      <MsalProvider instance={msalInstance}>
        <App />
      </MsalProvider>
    </React.StrictMode>,
  );
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('MSAL initialization failed:', err);

  root.render(
    <React.StrictMode>
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'Arial, sans-serif' }}>
        <div style={{ textAlign: 'center', maxWidth: 460, padding: 16 }}>
          <h2 style={{ marginBottom: 8 }}>Initialization failed</h2>
          <p style={{ margin: 0, color: '#555' }}>Unable to initialize Microsoft authentication. Please refresh and try again.</p>
        </div>
      </div>
    </React.StrictMode>,
  );
});
