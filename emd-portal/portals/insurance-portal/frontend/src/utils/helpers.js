export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || amount === '') {
    return '-';
  }
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount)) {
    return '-';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(numAmount);
};

export const formatDate = (dateString) => {
  if (!dateString) {
    return '-';
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return '-';
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatPolicyNumberWithVehicle = (policy = {}) => {
  const policyNumber = formatSeplReferenceNumber(policy?.policy_number) || '-';
  const vehicleName = [policy?.vehicle_make, policy?.vehicle_model]
    .filter(Boolean)
    .join(' ')
    .trim();

  if (!vehicleName) return policyNumber;

  const policyType = String(policy?.policy_type || '').toLowerCase();
  // Show vehicle name only for motor policies. If policy_type is missing but
  // vehicle fields exist (motor-only pages), still include vehicle name.
  const isMotorPolicy = !policyType || policyType.includes('motor');

  return isMotorPolicy ? `${policyNumber} (${vehicleName})` : policyNumber;
};

export const formatUserDisplayName = (name = '') => {
  const raw = String(name || '').trim();
  if (!raw) return 'User';

  const words = raw
    .replace(/[:\-_/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);

  if (words.length === 0) return 'User';

  const isSeplPrefix = String(words[0]).toUpperCase() === 'SEPL';
  const cleanedWords = isSeplPrefix ? words.slice(1) : words;
  const cleaned = cleanedWords.join(' ').trim();

  return cleaned || words.join(' ').trim() || 'User';
};

export const calculateAnnualPremium = (amount, frequency) => {
  const premiumAmount = parseFloat(amount);
  switch (frequency.toLowerCase()) {
    case 'monthly':
      return premiumAmount * 12;
    case 'quarterly':
      return premiumAmount * 4;
    case 'yearly':
    case 'annual':
      return premiumAmount;
    default:
      return premiumAmount;
  }
};

export const formatSeplReferenceNumber = (refNumber) => {
  if (!refNumber) return refNumber;
  const ref = String(refNumber).trim();
  
  // Transform old format "SEPL - D26..." to new format "SEPL - 26D..."
  // Old pattern: SEPL - D followed by 2-digit year
  const oldPattern = /SEPL\s*-\s*D(\d{2})/i;
  if (oldPattern.test(ref)) {
    return ref.replace(oldPattern, 'SEPL - $1D');
  }
  
  return ref;
};

export const getDaysUntilExpiry = (expiryDate) => {
  if (!expiryDate) return null;
  const today = new Date();
  const expiry = new Date(expiryDate);
  if (isNaN(expiry.getTime())) return null;
  const diffTime = expiry - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

export const getExpiryStatus = (expiryDate) => {
  const days = getDaysUntilExpiry(expiryDate);
  if (days === null) return { status: 'unknown', color: 'gray' };
  if (days < 0) return { status: 'expired', color: 'red' };
  if (days <= 30) return { status: 'expiring-soon', color: 'red' };
  if (days <= 60) return { status: 'due-soon', color: 'yellow' };
  return { status: 'active', color: 'green' };
};

// Country code and phone validation mapping
const countryPhoneMap = {
  'IN': { code: '+91', pattern: /^\d{10}$/, name: 'India', startDigits: ['6', '7', '8', '9'], minLength: 10, maxLength: 10 },
  'US': { code: '+1', pattern: /^\d{10}$/, name: 'United States', startDigits: ['2', '3', '4', '5', '6', '7', '8', '9'], minLength: 10, maxLength: 10 },
  'UK': { code: '+44', pattern: /^\d{10}$/, name: 'United Kingdom', startDigits: ['7'], minLength: 10, maxLength: 10 },
  'CA': { code: '+1', pattern: /^\d{10}$/, name: 'Canada', startDigits: ['2', '3', '4', '5', '6', '7', '8', '9'], minLength: 10, maxLength: 10 },
  'AU': { code: '+61', pattern: /^\d{9}$/, name: 'Australia', startDigits: ['4'], minLength: 9, maxLength: 9 },
  'SG': { code: '+65', pattern: /^\d{8}$/, name: 'Singapore', startDigits: ['6', '8', '9'], minLength: 8, maxLength: 8 },
};

export const validatePhoneNumber = (countryCode, phoneNumber) => {
  // 1. Mandatory field check
  if (!phoneNumber || phoneNumber.trim() === '') {
    return { valid: false, error: 'Phone number is mandatory and cannot be empty' };
  }

  if (!countryCode) {
    return { valid: false, error: 'Country code is required' };
  }

  const config = countryPhoneMap[countryCode];
  if (!config) {
    return { valid: false, error: 'Invalid country code selected' };
  }

  // Remove any spaces, hyphens, or special characters
  const cleanNumber = phoneNumber.replace(/\s|-|\(|\)|\./g, '');

  // 2. Check for digits only
  if (!/^\d+$/.test(cleanNumber)) {
    return { valid: false, error: 'Phone number must contain digits only (no letters or special characters)' };
  }

  // 3. Check for no spaces, hyphens, or special characters in original
  if (/[\s\-\(\)\.]/.test(phoneNumber)) {
    return { valid: false, error: 'Phone number cannot contain spaces, hyphens, or special characters' };
  }

  // 4. Check for leading zeros
  if (cleanNumber.startsWith('0')) {
    return { valid: false, error: 'Phone number cannot start with zero' };
  }

  // 5. Check minimum and maximum length
  if (cleanNumber.length < config.minLength) {
    return { valid: false, error: `Phone number must be at least ${config.minLength} digits for ${config.name}` };
  }

  if (cleanNumber.length > config.maxLength) {
    return { valid: false, error: `Phone number must be maximum ${config.maxLength} digits for ${config.name}` };
  }

  // 6. Check if starts with valid country-specific prefix
  const firstDigit = cleanNumber.charAt(0);
  if (!config.startDigits.includes(firstDigit)) {
    return { valid: false, error: `Phone number for ${config.name} must start with ${config.startDigits.join(', ')}` };
  }

  // 7. Check for repeated single digit sequence
  const isRepeated = /^(\d)\1+$/.test(cleanNumber);
  if (isRepeated) {
    return { valid: false, error: 'Phone number cannot be repeated digits (e.g., 0000000000, 1111111111)' };
  }

  // 8. Check for sequential numbers (ascending or descending)
  const isAscendingSequential = cleanNumber.split('').every((digit, index) => {
    if (index === 0) return true;
    return parseInt(digit) === parseInt(cleanNumber[index - 1]) + 1;
  });

  const isDescendingSequential = cleanNumber.split('').every((digit, index) => {
    if (index === 0) return true;
    return parseInt(digit) === parseInt(cleanNumber[index - 1]) - 1;
  });

  if (isAscendingSequential || isDescendingSequential) {
    return { valid: false, error: 'Phone number cannot be sequential (e.g., 1234567890, 9876543210)' };
  }

  // 9. Final pattern validation
  if (!config.pattern.test(cleanNumber)) {
    return { valid: false, error: `Invalid phone number format for ${config.name}` };
  }

  return { valid: true, formatted: `${config.code}${cleanNumber}` };
};

export const getCountryCodes = () => Object.entries(countryPhoneMap).map(([code, data]) => ({
  code,
  display: `${data.name} (${data.code})`
}));
// Error handling utilities
export const handleApiError = (error, defaultMessage = 'An error occurred') => {
  if (!error) {
    return {
      message: defaultMessage,
      statusCode: 500
    };
  }

  // Handle structured error responses from API
  if (error.message) {
    const statusCode = error.originalError?.response?.status || 500;
    return {
      message: error.message,
      statusCode,
      details: error.details || error.originalError?.message
    };
  }

  // Handle Axios error responses
  if (error.response) {
    return {
      message: error.response.data?.error || defaultMessage,
      statusCode: error.response.status,
      details: error.response.data?.details
    };
  }

  // Handle network errors
  if (error.request && !error.response) {
    return {
      message: 'Network error. Please check your internet connection.',
      statusCode: 0,
      details: error.message
    };
  }

  // Handle client-side errors
  return {
    message: error.message || defaultMessage,
    statusCode: 500
  };
};

export const getErrorPageConfig = (statusCode) => {
  const configs = {
    400: {
      title: 'Invalid Request',
      message: 'The request could not be processed. Please check your input and try again.',
      icon: '⚠️'
    },
    401: {
      title: 'Session Expired',
      message: 'Your session has expired. Please log in again to continue.',
      icon: '🔐'
    },
    403: {
      title: 'Access Denied',
      message: 'You do not have permission to access this resource.',
      icon: '🚫'
    },
    404: {
      title: 'Page Not Found',
      message: 'The page you are looking for does not exist.',
      icon: '🔍'
    },
    500: {
      title: 'Server Error',
      message: 'Something went wrong on our end. Please try again later.',
      icon: '💥'
    },
    503: {
      title: 'Service Unavailable',
      message: 'The service is temporarily unavailable. Please try again soon.',
      icon: '⚙️'
    }
  };

  return configs[statusCode] || configs[500];
};

/**
 * Generate a SEPL reference number in format: SEPL-26D + sequential number
 * Format: SEPL-26D00001, SEPL-26D00002, etc.
 * Can optionally accept a sequence number; if not provided, generates a random 5-digit sequence
 */
export const generateSeplReferenceNumber = (sequenceNumber = null) => {
  const currentYear = new Date().getFullYear();
  const yearSuffix = String(currentYear).slice(-2); // Get last 2 digits (26 for 2026)
  const prefix = `SEPL-${yearSuffix}D`;

  // If sequence number provided, use it; otherwise generate a random one
  const sequence = sequenceNumber !== null 
    ? String(sequenceNumber).padStart(5, '0')
    : String(Math.floor(Math.random() * 99999) + 1).padStart(5, '0');

  return `${prefix}${sequence}`;
};
