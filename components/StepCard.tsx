import React from 'react';

interface StepCardProps {
  title: string;
  stepNumber: number;
  isActive: boolean;
  isCompleted: boolean;
  children: React.ReactNode;
}

export const StepCard: React.FC<StepCardProps> = ({ title, stepNumber, isActive, isCompleted, children }) => {
  return (
    <div className={`relative p-6 rounded-2xl border transition-all duration-300 ${
      isActive 
        ? 'bg-white border-blue-500 shadow-xl scale-100 z-10' 
        : isCompleted 
          ? 'bg-gray-50 border-green-200 opacity-90' 
          : 'bg-gray-50 border-gray-200 opacity-60'
    }`}>
      <div className="flex items-center mb-4">
        <div className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold mr-3 ${
          isActive 
            ? 'bg-blue-600 text-white' 
            : isCompleted 
              ? 'bg-green-500 text-white' 
              : 'bg-gray-300 text-gray-600'
        }`}>
          {isCompleted ? '✓' : stepNumber}
        </div>
        <h3 className={`text-lg font-semibold ${isActive ? 'text-gray-900' : 'text-gray-500'}`}>
          {title}
        </h3>
      </div>
      <div className={isActive ? 'block' : 'hidden md:block'}>
        {children}
      </div>
    </div>
  );
};