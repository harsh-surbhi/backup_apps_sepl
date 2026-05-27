import { Configuration, LogLevel, NavigationClient, NavigationOptions } from '@azure/msal-browser';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

const clientId = process.env.REACT_APP_AZURE_CLIENT_ID || '';
const authority = process.env.REACT_APP_AZURE_AUTHORITY || `https://login.microsoftonline.com/${process.env.REACT_APP_AZURE_TENANT_ID || 'common'}`;
const webRedirectUri = process.env.REACT_APP_REDIRECT_URI || `${window.location.origin}/auth-callback`;
export const nativeRedirectUri = process.env.REACT_APP_NATIVE_REDIRECT_URI || 'com.sepl.emp://auth';
const redirectUri = Capacitor.isNativePlatform() ? nativeRedirectUri : webRedirectUri;
export const nativeAuthResponseStorageKey = 'sepl.nativeAuthRedirectResponse';

// The absolute URL of the web-side auth-callback page.
// Used to navigate back to our app after the native auth browser closes.
export const webCallbackUrl = process.env.REACT_APP_REDIRECT_URI || `${window.location.origin}/auth-callback`;

/**
 * Custom MSAL navigation client for Capacitor/Android.
 *
 * The default MSAL behaviour calls window.location.assign() which navigates
 * the Capacitor WebView to Microsoft's login page, destroying our React app
 * context, wiping sessionStorage (MSAL's PKCE state), and preventing the
 * appUrlOpen callback from reaching our code.
 *
 * This override instead opens the auth URL in a Chrome Custom Tab via the
 * Capacitor Browser plugin, leaving our WebView (and its localStorage/cache)
 * completely intact. When Microsoft redirects to com.sepl.emp://auth?code=...
 * Android closes the Custom Tab and fires appUrlOpen in our still-running
 * WebView.
 */
class CapacitorNavigationClient extends NavigationClient {
  async navigateExternal(url: string, _options: NavigationOptions): Promise<boolean> {
    await Browser.open({ url });
    return true; // tell MSAL we handled the navigation
  }
}

// On Android (Capacitor) the WebView can be killed while the external browser
// is open for Microsoft login. sessionStorage is destroyed when that happens,
// so MSAL loses its PKCE verifier and request cache, and returns null on the
// callback. Use localStorage on native so the state survives backgrounding.
const cacheLocation = Capacitor.isNativePlatform() ? 'localStorage' : 'sessionStorage';

export const msalConfig: Configuration = {
  auth: {
    clientId,
    authority,
    redirectUri,
    postLogoutRedirectUri: redirectUri,
    navigateToLoginRequestUrl: false,
  },
  cache: {
    cacheLocation,
    storeAuthStateInCookie: Capacitor.isNativePlatform(),
  },
  system: {
    allowNativeBroker: false,
    // Use our custom client on Android so Browser.open() keeps the WebView alive
    navigationClient: Capacitor.isNativePlatform() ? new CapacitorNavigationClient() : undefined,
    loggerOptions: {
      loggerCallback: (level, message, containsPii) => {
        if (containsPii) return;
        // Log all MSAL messages on native so they surface in adb logcat / WebView console
        if (Capacitor.isNativePlatform()) {
          if (level === LogLevel.Error) {
            console.error('[MSAL]', message);
          } else if (level === LogLevel.Warning) {
            console.warn('[MSAL]', message);
          } else {
            console.log('[MSAL]', message);
          }
          return;
        }
        if (level === LogLevel.Error) return;
        if (level === LogLevel.Warning) return;
      },
      piiLoggingEnabled: false,
      logLevel: Capacitor.isNativePlatform() ? LogLevel.Verbose : LogLevel.Warning,
    },
  },
};

export const loginRequest = {
  scopes: ['User.Read'],
};
