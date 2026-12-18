import React from 'react';

/**
 * FSSAI-compliant Veg (green square + circle) / Non-Veg (red square + triangle) icon.
 */
export default function DietIndicator({ dietType = 'VEG', size = 'sm' }) {
  const isNonVeg = dietType === 'NON_VEG';
  const boxSize = size === 'md' ? 'h-5 w-5' : 'h-4 w-4';

  return (
    <span
      title={isNonVeg ? 'Non-Veg' : 'Veg'}
      className={`inline-flex shrink-0 items-center justify-center rounded-sm border-2 ${boxSize} ${
        isNonVeg ? 'border-red-600' : 'border-emerald-600'
      }`}
    >
      {isNonVeg ? (
        <span
          className="h-0 w-0 border-x-[4px] border-b-[7px] border-x-transparent border-b-red-600"
          aria-hidden="true"
        />
      ) : (
        <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
      )}
    </span>
  );
}
