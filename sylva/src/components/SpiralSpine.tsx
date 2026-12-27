import React from 'react';

interface SpiralSpineProps {
  rings?: number;
  variant?: 'binder-seam' | 'center-gutter';
  className?: string;
}

export function SpiralSpine({ rings = 14, variant = 'center-gutter', className = '' }: SpiralSpineProps) {
  const isSeam = variant === 'binder-seam';

  return (
    <div
      className={`pointer-events-none select-none flex flex-col justify-evenly items-center ${
        isSeam ? 'w-6 -mx-3 z-20' : 'w-12 -mx-6 z-20'
      } ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: rings }).map((_, idx) => (
        <div key={idx} className="relative flex items-center justify-center w-full h-5">
          {/* Punched holes */}
          {!isSeam && (
            <div
              className="absolute left-0.5 w-2.5 h-2.5 rounded-full bg-[#3e3426]/60 shadow-inner"
            />
          )}
          <div
            className={`absolute ${isSeam ? 'right-0.5' : 'right-0.5'} w-2.5 h-2.5 rounded-full bg-[#3e3426]/60 shadow-inner`}
          />

          {/* Twin-loop metallic ring */}
          <svg
            viewBox={isSeam ? '0 0 28 18' : '0 0 56 20'}
            className={isSeam ? 'w-7 h-[18px] drop-shadow-[0_2px_2px_rgba(24,20,12,0.45)]' : 'w-14 h-[20px] drop-shadow-[0_2px_2.5px_rgba(24,20,12,0.4)]'}
          >
            {isSeam ? (
              <>
                <path
                  d="M2 5 C10 1, 20 1, 25 7 C27 10, 24 14, 17 14 C10 14, 4 12, 2 11"
                  fill="none"
                  stroke="var(--spiral-shadow)"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                />
                <path
                  d="M2 5 C10 1, 20 1, 25 7 C27 10, 24 14, 17 14 C10 14, 4 12, 2 11"
                  fill="none"
                  stroke="var(--spiral-main)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M5 4 C11 2, 18 2, 22 5.5"
                  fill="none"
                  stroke="var(--spiral-highlight)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </>
            ) : (
              <>
                {/* Top wire */}
                <path
                  d="M6 7 C12 2, 44 2, 50 7"
                  fill="none"
                  stroke="var(--spiral-shadow)"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d="M6 7 C12 2, 44 2, 50 7"
                  fill="none"
                  stroke="var(--spiral-main)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M12 4.5 C20 2.6, 36 2.6, 44 4.5"
                  fill="none"
                  stroke="var(--spiral-highlight)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* Bottom twin wire */}
                <path
                  d="M6 14 C12 9, 44 9, 50 14"
                  fill="none"
                  stroke="var(--spiral-shadow)"
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d="M6 14 C12 9, 44 9, 50 14"
                  fill="none"
                  stroke="var(--spiral-main)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M12 11.5 C20 9.6, 36 9.6, 44 11.5"
                  fill="none"
                  stroke="var(--spiral-highlight)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </>
            )}
          </svg>
        </div>
      ))}
    </div>
  );
}
