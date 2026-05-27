import React, { useState, useEffect } from 'react';
import { FaTimes, FaExclamationCircle, FaInfoCircle, FaCheckCircle } from 'react-icons/fa';

const ErrorNotification = ({ error, onClose, autoClose = 5000 }) => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    if (autoClose) {
      const timer = setTimeout(() => {
        setIsVisible(false);
        onClose?.();
      }, autoClose);
      return () => clearTimeout(timer);
    }
  }, [autoClose, onClose]);

  if (!isVisible) return null;

  const errorType = error?.type || 'error';
  const message = error?.message || 'An unexpected error occurred';
  const details = error?.details;

  const configMap = {
    error: {
      icon: FaExclamationCircle,
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      titleColor: 'text-red-800',
      textColor: 'text-red-700',
      buttonColor: 'hover:bg-red-100'
    },
    warning: {
      icon: FaExclamationCircle,
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      titleColor: 'text-yellow-800',
      textColor: 'text-yellow-700',
      buttonColor: 'hover:bg-yellow-100'
    },
    info: {
      icon: FaInfoCircle,
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      titleColor: 'text-blue-800',
      textColor: 'text-blue-700',
      buttonColor: 'hover:bg-blue-100'
    },
    success: {
      icon: FaCheckCircle,
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      titleColor: 'text-green-800',
      textColor: 'text-green-700',
      buttonColor: 'hover:bg-green-100'
    }
  };

  const config = configMap[errorType] || configMap.error;
  const IconComponent = config.icon;

  return (
    <div
      className={`fixed top-4 right-4 max-w-md w-full ${config.bgColor} border ${config.borderColor} rounded-lg shadow-lg p-4 z-50 animate-slide-in`}
      role="alert"
    >
      <div className="flex items-start gap-4">
        <IconComponent className={`${config.textColor} text-xl flex-shrink-0 mt-0.5`} />

        <div className="flex-1 min-w-0">
          <h3 className={`font-semibold ${config.titleColor} mb-1`}>
            {errorType === 'success' ? 'Success' : errorType === 'info' ? 'Information' : errorType === 'warning' ? 'Warning' : 'Error'}
          </h3>
          <p className={`text-sm ${config.textColor} break-words`}>
            {message}
          </p>
          {details && (
            <p className={`text-xs ${config.textColor} mt-2 opacity-75 break-words`}>
              {details}
            </p>
          )}
        </div>

        <button
          onClick={() => {
            setIsVisible(false);
            onClose?.();
          }}
          className={`flex-shrink-0 ${config.buttonColor} rounded p-1.5 transition`}
          aria-label="Close notification"
        >
          <FaTimes className={config.textColor} />
        </button>
      </div>
    </div>
  );
};

export default ErrorNotification;
