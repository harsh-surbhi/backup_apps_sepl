import React from 'react';
import { Link } from 'react-router-dom';

const AccessDenied = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-gray-800 px-4">
    <div className="bg-white shadow-2xl rounded-2xl p-10 max-w-lg w-full text-center">
      <div className="text-6xl mb-4">🚫</div>
      <h1 className="text-3xl font-bold text-gray-900 mb-3">Access Denied</h1>
      <p className="text-gray-600 mb-6">You do not have permission to access the Insurance Portal.</p>
      <div className="space-y-3">
        <Link
          to="/"
          className="block w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition"
        >
          Go to Dashboard
        </Link>
        <a
          href="/login"
          className="block w-full py-3 rounded-xl bg-gray-100 text-gray-800 font-semibold hover:bg-gray-200 transition"
        >
          Switch Account
        </a>
      </div>
    </div>
  </div>
);

export default AccessDenied;
