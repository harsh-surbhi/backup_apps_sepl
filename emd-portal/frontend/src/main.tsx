import React from 'react';
import ReactDOM from 'react-dom/client';
import { PublicClientApplication } from '@azure/msal-browser';
import { MsalProvider } from '@azure/msal-react';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import App from './App';
import './index.css';
import { msalConfig, nativeAuthResponseStorageKey, nativeRedirectUri, webCallbackUrl } from './config/msal';
import { logAuthDebug } from './utils/authDebug';

const msalInstance = new PublicClientApplication(msalConfig);

const root = ReactDOM.createRoot(document.getElementById('root')!);

function getNativeAuthCallbackPayload(url?: string | null) {
  if (!url) return null;

  try {
    const parsedUrl = new URL(url);
    const configuredNativeUrl = new URL(nativeRedirectUri);
    if (parsedUrl.protocol !== configuredNativeUrl.protocol || parsedUrl.hostname !== configuredNativeUrl.hostname) {
      logAuthDebug('native-callback-ignored', {
        url,
        protocol: parsedUrl.protocol,
        host: parsedUrl.hostname,
      });
      return null;
    }

    const payload = parsedUrl.search || parsedUrl.hash || null;
    logAuthDebug('native-callback-parsed', {
      hasSearch: Boolean(parsedUrl.search),
      hasHash: Boolean(parsedUrl.hash),
      payloadLength: payload?.length || 0,
    });
    return payload;
  } catch (error) {
    console.error('Failed to parse native auth callback URL:', error);
    logAuthDebug('native-callback-parse-error', {
      url,
      error: error instanceof Error ? error.message : String(error),
    });
    return null;
  }
}

async function forwardNativeAuthCallback(url?: string | null) {
  const callbackPayload = getNativeAuthCallbackPayload(url);
  if (!callbackPayload) return;

  // Persist payload in both storages; localStorage survives any WebView restart
  sessionStorage.setItem(nativeAuthResponseStorageKey, callbackPayload);
  localStorage.setItem(nativeAuthResponseStorageKey, callbackPayload);

  logAuthDebug('native-callback-forwarded', {
    callbackPayloadLength: callbackPayload.length,
    payloadPrefix: callbackPayload.slice(0, 32),
    webCallbackUrl,
  });

  // Close the in-app browser (Chrome Custom Tab) if still open.
  // On Android, it typically closes automatically when the custom scheme fires,
  // but an explicit close ensures the user sees our app immediately.
  try { await Browser.close(); } catch { /* ignore if not open */ }

  // Navigate to the absolute auth-callback URL.
  // We must use an absolute URL (not relative path) because if the WebView was
  // at a different origin (e.g. Microsoft's login page), relative paths would
  // resolve against that origin instead of ours.
  window.location.replace(webCallbackUrl);
}

async function registerNativeAuthRedirectBridge() {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  logAuthDebug('native-bridge-register-start');
  const launchUrl = await CapacitorApp.getLaunchUrl();
  logAuthDebug('native-bridge-launch-url', { url: launchUrl?.url || null });
  forwardNativeAuthCallback(launchUrl?.url);

  CapacitorApp.addListener('appUrlOpen', ({ url }) => {
    logAuthDebug('native-bridge-app-url-open', { url });
    forwardNativeAuthCallback(url);
  });
}

async function bootstrap() {
  await msalInstance.initialize();
  await registerNativeAuthRedirectBridge();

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
