import React from 'react';

const Skeleton = ({ className = '', type = 'text' }) => {
  const baseClass = "bg-gray-200 animate-skeleton rounded-md";
  
  if (type === 'card') {
    return (
      <div className={`card-3d p-6 ${className}`}>
        <div className={`${baseClass} h-6 w-1/3 mb-4`}></div>
        <div className={`${baseClass} h-10 w-full mb-2`}></div>
        <div className={`${baseClass} h-4 w-2/3`}></div>
      </div>
    );
  }

  if (type === 'avatar') {
    return <div className={`${baseClass} rounded-full ${className}`}></div>;
  }

  // default 'text'
  return <div className={`${baseClass} h-4 w-full ${className}`}></div>;
};

export default Skeleton;
