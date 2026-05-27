# Custom Error Pages & Notifications System

## Overview
A comprehensive error handling system that displays user-friendly error messages instead of white screens or generic errors.

## Components

### 1. **ErrorPage Component**
Display full-page error messages with different error types.

**Location:** `src/pages/ErrorPage.jsx`

**Features:**
- Color-coded by error type (red for errors, yellow for warnings, blue for info, orange for others)
- Displays error code, title, and descriptive message
- Action buttons: Go Back, Dashboard, Reload
- Shows detailed error info in development mode only
- Responsive design

**Usage:**
```jsx
import ErrorPage from './pages/ErrorPage';

<ErrorPage
  statusCode={500}
  title="Server Error"
  message="Something went wrong on our end"
  details="Detailed error info here"
  showDetails={true}
/>
```

### 2. **ErrorBoundary Component**
Catches React component errors and displays error page.

**Location:** `src/components/ErrorBoundary.jsx`

**Features:**
- Catches component rendering errors
- Prevents entire app crash
- Shows detailed stack traces in development
- Provides recovery options

**Usage:**
Already wrapped around entire app in `App.jsx`:
```jsx
<ErrorBoundary>
  {/* Your app content */}
</ErrorBoundary>
```

### 3. **ErrorNotification Component**
Toast-style notification for inline error messages.

**Location:** `src/components/ErrorNotification.jsx`

**Features:**
- Appears in top-right corner
- Auto-dismisses after 5 seconds
- Color-coded by type (error, warning, info, success)
- Can show additional details
- Close button for manual dismiss
- Smooth slide-in/out animations

**Usage:**
```jsx
import ErrorNotification from '../components/ErrorNotification';

<ErrorNotification
  error={{ 
    message: 'Failed to save',
    type: 'error',
    details: 'Email already exists'
  }}
  onClose={() => setShowError(false)}
  autoClose={5000}
/>
```

### 4. **Notification Context**
Global state management for notifications.

**Location:** `src/context/NotificationContext.jsx`

**Methods:**
```javascript
const notify = useNotification();

// Show notifications
notify.success(message, duration)
notify.error(message, duration)
notify.warning(message, duration)
notify.info(message, duration)

// Show detailed error
notify.showError(message, details)

// Hide error
notify.hideError()
```

## Error Types & Pages

### 400 - Invalid Request
- **When:** Validation fails, malformed data
- **Color:** Yellow/Orange
- **Message:** "Please check your input and try again"
- **Example:** Duplicate email, invalid format

### 401 - Session Expired
- **When:** Token expired, user logged out
- **Color:** Blue
- **Message:** "Please log in again"
- **Auto-Action:** Redirect to /login

### 403 - Access Denied
- **When:** User lacks permissions
- **Color:** Red
- **Message:** "You don't have permission"
- **Example:** Non-admin trying to delete user

### 404 - Page Not Found
- **When:** Route/resource doesn't exist
- **Color:** Orange
- **Message:** "The page you're looking for does not exist"

### 500 - Server Error
- **When:** Unexpected server error
- **Color:** Red
- **Message:** "Something went wrong on our end"

### 503 - Service Unavailable
- **When:** Database offline, server down
- **Color:** Orange
- **Message:** "Service temporarily unavailable"

## Implementation Guide

### Using Error Notifications in Components

```jsx
import { useNotification } from '../context/NotificationContext';
import apiClient from '../services/api';

function MyComponent() {
  const notify = useNotification();
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/data');
      notify.success('Data loaded successfully');
    } catch (error) {
      // Error message automatically user-friendly from API
      notify.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button onClick={fetchData} disabled={loading}>
      {loading ? 'Loading...' : 'Load Data'}
    </button>
  );
}
```

### Using Error Details

```jsx
try {
  await apiClient.post('/api/policies', policyData);
  notify.success('Policy created successfully');
} catch (error) {
  // Show error with additional details
  notify.showError(
    'Failed to create policy',
    'Policy number already exists'
  );
}
```

### Handling Different Error Types

```jsx
try {
  await apiClient.delete(`/api/user/${id}`);
  notify.success('User deleted');
} catch (error) {
  if (error.originalError?.response?.status === 403) {
    notify.warning('You cannot delete this user');
  } else if (error.originalError?.response?.status === 404) {
    notify.error('User not found');
  } else {
    notify.error(error.message);
  }
}
```

## Error Flow Diagram

```
API Call Error
    ↓
API Service Interceptor (captures + formats)
    ↓
Error Object with message, statusCode, details
    ↓
Component try-catch block
    ↓
notify.error() or notify.showError()
    ↓
ErrorNotification displays in top-right corner
    ↓
Auto-dismisses after 5 seconds
```

## Error Pages Routes

The following routes display error pages:

```
/error           - Shows custom error page based on state
/error/400       - Invalid Request page
/error/401       - Session Expired page
/error/403       - Access Denied page
/error/404       - Page Not Found page
/error/500       - Server Error page
/error/503       - Service Unavailable page
```

## CSS Classes

### Animation Classes
```css
.animate-slide-in   /* Notification slides in from right */
.animate-slide-out  /* Notification slides out to right */
.animate-fade-in    /* Smooth fade in */
.animate-fade-out   /* Smooth fade out */
```

## Development Mode Features

In development (`NODE_ENV === 'development'`):
- Stack traces are visible
- Detailed error information shown
- Console logs include [Controller] prefixes
- Component error stack visible in ErrorBoundary

## Production Mode

In production (`NODE_ENV === 'production'`):
- No stack traces displayed
- Generic error messages for sensitive info
- Detailed errors only in browser console
- User sees only helpful, non-technical messages

## Best Practices

1. **Always use try-catch for async operations**
   ```javascript
   try {
     await asyncOperation();
   } catch (error) {
     notify.error(error.message);
   }
   ```

2. **Show specific, actionable messages**
   ```javascript
   // ✓ Good
   notify.error('Email already registered. Use a different email.');
   
   // ✗ Bad
   notify.error('Error');
   ```

3. **Use appropriate notification type**
   ```javascript
   notify.success('Saved')    // Operation succeeded
   notify.warning('Review')   // Caution needed
   notify.error('Failed')     // Operation failed
   notify.info('Note')        // Just information
   ```

4. **Handle 401 errors specially**
   ```javascript
   // Already handled by API interceptor
   // Automatically redirects to /login
   ```

5. **Provide recovery options**
   ```javascript
   notify.error(
     'Network error. Check connection and try again.'
   );
   ```

## Testing Error Scenarios

### 1. Trigger Validation Error
```javascript
try {
  if (!email.includes('@')) {
    throw new Error('Invalid email format');
  }
} catch (error) {
  notify.error(error.message);
}
```

### 2. Trigger API 404
```javascript
await apiClient.get('/api/invalid-endpoint');
// Shows: "API endpoint not found"
```

### 3. Trigger 401
```javascript
// Logout first, then try API call
await apiClient.get('/api/protected-endpoint');
// Redirects to /login
```

### 4. Trigger Component Error
```javascript
// Use ErrorHandlingExample component
// Click buttons to test different errors
```

## Performance Considerations

- Notifications auto-dismiss after 5 seconds (configurable)
- Multiple notifications stack in top-right corner
- Animations use CSS (GPU accelerated)
- Error details only render in dev mode
- No impact on production performance

## Troubleshooting

**Notification not showing?**
- Ensure component is wrapped in `NotificationProvider`
- Check if `useNotification()` hook is called
- Verify notification context is imported

**Error page showing white screen?**
- Check browser console for actual error
- Ensure `ErrorBoundary` wraps app
- Verify component doesn't have render errors

**Wrong error message?**
- Check API response `error` field
- Verify error handling in catch block
- Check API interceptor in `api.js`

**Animation not working?**
- Verify Tailwind CSS is loaded
- Check custom animations in `index.css`
- Ensure browser supports CSS animations

## Related Files

- `src/pages/ErrorPage.jsx` - Error page component
- `src/pages/ErrorDisplay.jsx` - Error router
- `src/components/ErrorBoundary.jsx` - Component error catcher
- `src/components/ErrorNotification.jsx` - Notification component
- `src/context/NotificationContext.jsx` - Global notification state
- `src/services/api.js` - API error handling
- `src/utils/helpers.js` - Error utility functions
- `src/index.css` - Error animations
