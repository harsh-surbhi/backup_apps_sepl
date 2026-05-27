import React, { useState } from 'react';
import { useNotification } from '../context/NotificationContext';
import ErrorNotification from '../components/ErrorNotification';

/**
 * Example Component - Error Handling Usage Guide
 * This shows how to properly handle and display errors in the application
 */

const ErrorHandlingExample = () => {
  const notify = useNotification();
  const [activeExample, setActiveExample] = useState(null);

  // Example 1: API Error Handling
  const handleApiErrorExample = async () => {
    try {
      // Simulate an API call
      const response = await fetch('/api/invalid-endpoint');
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
    } catch (error) {
      notify.error('Failed to fetch data. Please try again.');
    }
  };

  // Example 2: Validation Error
  const handleValidationError = () => {
    const email = 'invalid-email';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(email)) {
      notify.error('Please enter a valid email address');
    }
  };

  // Example 3: Success Notification
  const handleSuccess = () => {
    notify.success('Operation completed successfully!');
  };

  // Example 4: Info Notification
  const handleInfo = () => {
    notify.info('This is an informational message');
  };

  // Example 5: Warning Notification
  const handleWarning = () => {
    notify.warning('Please review your input');
  };

  // Example 6: Error with Details
  const handleDetailedError = () => {
    notify.showError(
      'Failed to save policy',
      'Policy number already exists in the system'
    );
  };

  return (
    <div className="space-y-6 p-6">
      <div className="card">
        <h2 className="text-2xl font-bold mb-4">Error Handling Examples</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Example 1 */}
          <button
            onClick={handleApiErrorExample}
            className="btn bg-red-600 hover:bg-red-700 text-white text-left"
          >
            <span className="font-bold">API Error</span>
            <p className="text-sm">Shows when API call fails</p>
          </button>

          {/* Example 2 */}
          <button
            onClick={handleValidationError}
            className="btn bg-yellow-600 hover:bg-yellow-700 text-white text-left"
          >
            <span className="font-bold">Validation Error</span>
            <p className="text-sm">Shows input validation failures</p>
          </button>

          {/* Example 3 */}
          <button
            onClick={handleSuccess}
            className="btn bg-green-600 hover:bg-green-700 text-white text-left"
          >
            <span className="font-bold">Success Message</span>
            <p className="text-sm">Shows successful operations</p>
          </button>

          {/* Example 4 */}
          <button
            onClick={handleInfo}
            className="btn bg-blue-600 hover:bg-blue-700 text-white text-left"
          >
            <span className="font-bold">Info Message</span>
            <p className="text-sm">Shows informational notices</p>
          </button>

          {/* Example 5 */}
          <button
            onClick={handleWarning}
            className="btn bg-orange-600 hover:bg-orange-700 text-white text-left"
          >
            <span className="font-bold">Warning Message</span>
            <p className="text-sm">Shows warnings to user</p>
          </button>

          {/* Example 6 */}
          <button
            onClick={handleDetailedError}
            className="btn bg-red-600 hover:bg-red-700 text-white text-left"
          >
            <span className="font-bold">Error with Details</span>
            <p className="text-sm">Shows detailed error information</p>
          </button>
        </div>
      </div>

      {/* Code Examples */}
      <div className="card">
        <h3 className="text-xl font-bold mb-4">Code Examples</h3>

        <div className="space-y-4">
          {/* Example 1: Basic Error */}
          <div className="border-l-4 border-red-500 bg-red-50 p-4 rounded">
            <p className="font-mono text-sm text-gray-800">
              notify.error('Operation failed')
            </p>
            <p className="text-gray-600 text-sm mt-1">Shows red error notification</p>
          </div>

          {/* Example 2: Success */}
          <div className="border-l-4 border-green-500 bg-green-50 p-4 rounded">
            <p className="font-mono text-sm text-gray-800">
              notify.success('Changes saved successfully')
            </p>
            <p className="text-gray-600 text-sm mt-1">Shows green success notification</p>
          </div>

          {/* Example 3: API Error Handling */}
          <div className="border-l-4 border-blue-500 bg-blue-50 p-4 rounded">
            <p className="font-mono text-sm text-gray-800">
{`try {
  const data = await apiClient.get('/users');
} catch (error) {
  notify.error(error.message);
}`}
            </p>
            <p className="text-gray-600 text-sm mt-1">Proper error handling pattern</p>
          </div>

          {/* Example 4: Detailed Error */}
          <div className="border-l-4 border-purple-500 bg-purple-50 p-4 rounded">
            <p className="font-mono text-sm text-gray-800">
              notify.showError('Validation failed', 'Email already exists')
            </p>
            <p className="text-gray-600 text-sm mt-1">Shows error with details</p>
          </div>
        </div>
      </div>

      {/* Error Pages Guide */}
      <div className="card">
        <h3 className="text-xl font-bold mb-4">Available Error Pages</h3>

        <div className="space-y-2 text-sm">
          <p><strong>400:</strong> Invalid Request - When user input is invalid</p>
          <p><strong>401:</strong> Session Expired - When authentication fails</p>
          <p><strong>403:</strong> Access Denied - When user lacks permissions</p>
          <p><strong>404:</strong> Page Not Found - When route doesn't exist</p>
          <p><strong>500:</strong> Server Error - When server encounters error</p>
          <p><strong>503:</strong> Service Unavailable - When service is down</p>
        </div>
      </div>

      {/* Best Practices */}
      <div className="card border-green-200">
        <h3 className="text-xl font-bold mb-4 text-green-700">✓ Best Practices</h3>

        <ul className="space-y-2 text-sm">
          <li>✓ Always wrap API calls in try-catch blocks</li>
          <li>✓ Show user-friendly error messages</li>
          <li>✓ Use appropriate notification types (error, warning, success, info)</li>
          <li>✓ Auto-dismiss notifications after 5 seconds</li>
          <li>✓ Provide actionable error messages</li>
          <li>✓ Log detailed errors to console in development</li>
          <li>✓ Show error boundaries for component crashes</li>
          <li>✓ Never expose sensitive system information</li>
        </ul>
      </div>
    </div>
  );
};

export default ErrorHandlingExample;

/**
 * USAGE GUIDE:
 * 
 * 1. Import the notification hook:
 *    import { useNotification } from '../context/NotificationContext';
 * 
 * 2. Use in your component:
 *    const notify = useNotification();
 * 
 * 3. Show notifications:
 *    notify.success('Success message')
 *    notify.error('Error message')
 *    notify.warning('Warning message')
 *    notify.info('Info message')
 *    notify.showError('Message', 'Details')
 * 
 * 4. Handle API errors:
 *    try {
 *      const response = await apiClient.get('/endpoint');
 *    } catch (error) {
 *      notify.error(error.message);
 *    }
 * 
 * 5. Error pages automatically show for:
 *    - Component crashes (ErrorBoundary)
 *    - 401 errors (redirect to /login)
 *    - /error route (custom error display)
 */
