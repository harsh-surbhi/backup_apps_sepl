import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaHome, FaSyncAlt, FaArrowLeft } from 'react-icons/fa';

const ErrorPage = ({ 
  statusCode = 500, 
  title = 'Oops! Something went wrong', 
  message = 'An unexpected error occurred. Please try again later.',
  details = null,
  showDetails = false 
}) => {
  const navigate = useNavigate();

  const errorConfig = {
    400: {
      icon: '⚠️',
      title: 'Invalid Request',
      message: 'The request could not be processed. Please check your input and try again.',
      color: 'yellow'
    },
    401: {
      icon: '🔐',
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again to continue.',
      color: 'blue'
    },
    403: {
      icon: '🚫',
      title: 'Access Denied',
      message: 'You do not have permission to access this resource.',
      color: 'red'
    },
    404: {
      icon: '🔍',
      title: 'Page Not Found',
      message: 'The page you are looking for does not exist.',
      color: 'orange'
    },
    500: {
      icon: '💥',
      title: 'Server Error',
      message: 'Something went wrong on our end. Please try again later.',
      color: 'red'
    },
    503: {
      icon: '⚙️',
      title: 'Service Unavailable',
      message: 'The service is temporarily unavailable. Please try again soon.',
      color: 'orange'
    }
  };

  const config = errorConfig[statusCode] || errorConfig[500];
  const colorClass = {
    blue: 'text-blue-600',
    yellow: 'text-yellow-600',
    orange: 'text-orange-600',
    red: 'text-red-600'
  }[config.color];

  const bgColorClass = {
    blue: 'bg-blue-50',
    yellow: 'bg-yellow-50',
    orange: 'bg-orange-50',
    red: 'bg-red-50'
  }[config.color];

  const borderColorClass = {
    blue: 'border-blue-200',
    yellow: 'border-yellow-200',
    orange: 'border-orange-200',
    red: 'border-red-200'
  }[config.color];

  const buttonColorClass = {
    blue: 'bg-blue-600 hover:bg-blue-700',
    yellow: 'bg-yellow-600 hover:bg-yellow-700',
    orange: 'bg-orange-600 hover:bg-orange-700',
    red: 'bg-red-600 hover:bg-red-700'
  }[config.color];

  return (
    <div className={`min-h-screen ${bgColorClass} flex items-center justify-center px-4 py-12`}>
      <div className={`card max-w-2xl w-full border-2 ${borderColorClass}`}>
        <div className="text-center">
          <div className="text-7xl mb-6">{config.icon}</div>
          
          <h1 className={`text-4xl font-bold ${colorClass} mb-2`}>
            {title || config.title}
          </h1>
          
          <p className="text-gray-600 text-lg mb-8">
            {message || config.message}
          </p>

          {statusCode && (
            <div className={`inline-block px-4 py-2 rounded-lg ${bgColorClass} mb-8`}>
              <p className={`font-mono font-bold ${colorClass}`}>
                Error {statusCode}
              </p>
            </div>
          )}

          {details && showDetails && (
            <div className="bg-gray-100 border border-gray-300 rounded-lg p-4 mb-8 text-left">
              <p className="text-sm font-mono text-gray-700 break-words">
                {details}
              </p>
            </div>
          )}

          <div className="space-y-4 sm:space-y-0 sm:space-x-4 flex flex-col sm:flex-row justify-center">
            <button
              onClick={() => navigate(-1)}
              className={`btn ${buttonColorClass} text-white flex items-center justify-center gap-2`}
            >
              <FaArrowLeft size={16} />
              Go Back
            </button>

            <button
              onClick={() => navigate('/dashboard')}
              className={`btn ${buttonColorClass} text-white flex items-center justify-center gap-2`}
            >
              <FaHome size={16} />
              Dashboard
            </button>

            <button
              onClick={() => window.location.reload()}
              className={`btn bg-gray-600 hover:bg-gray-700 text-white flex items-center justify-center gap-2`}
            >
              <FaSyncAlt size={16} />
              Reload
            </button>
          </div>

          <p className="text-gray-500 text-sm mt-8">
            If this problem persists, please contact support.
          </p>
        </div>
      </div>
    </div>
  );
};

export default ErrorPage;
