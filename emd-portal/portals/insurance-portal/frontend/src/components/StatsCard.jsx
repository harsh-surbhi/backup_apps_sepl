import React from 'react';
import { formatCurrency } from '../utils/helpers';

const StatsCard = ({ title, value, icon: Icon, color = 'primary', subtitle }) => {
  const colorClasses = {
    primary: 'bg-primary-100 text-primary-600',
    green: 'bg-green-100 text-green-600',
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  const shouldFormatCurrency = typeof value === 'number' && (
    title.toLowerCase().includes('coverage') ||
    title.toLowerCase().includes('premium') ||
    title.toLowerCase().includes('paid') ||
    title.toLowerCase().includes('bonus') ||
    title.toLowerCase().includes('amount') ||
    title.toLowerCase().includes('sum insured')
  );

  return (
    <div className="card relative overflow-hidden group h-36 flex flex-col justify-between hover:shadow-lg transition-shadow duration-300 p-4">
      {/* Gradient background on hover */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
      
      {/* Content container */}
      <div className="relative z-10 flex flex-col justify-between h-full">
        {/* Text section - takes up most space */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {/* Title - smaller, lighter */}
          <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1 line-clamp-1">{title}</p>
          
          {/* Main value - prominent, bold, scaled down for fit */}
          <h3 className="text-lg font-bold text-gray-900 leading-tight mb-1 line-clamp-2">
            {shouldFormatCurrency ? formatCurrency(value) : value}
          </h3>
          
          {/* Subtitle - tiny, muted */}
          {subtitle && (
            <p className="text-xs font-medium text-gray-500 line-clamp-1">{subtitle}</p>
          )}
        </div>
        
        {/* Icon section - fixed size at bottom */}
        {Icon && (
          <div className="flex items-center justify-end pt-2 flex-shrink-0">
            <div className={`p-2 rounded-full ${colorClasses[color]} shadow-md transition-all duration-300 group-hover:scale-110`}>
              <Icon className="text-lg" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;
