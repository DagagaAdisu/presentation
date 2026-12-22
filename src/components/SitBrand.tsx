import React from 'react';

interface SitBrandProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
}

/**
 * Exact inline SVG recreation of the Shaggar Institute of Technology (SIT)
 * starburst emblem & geometric 4-circle astroid mark from the lecture template.
 */
export const SitLogoMark: React.FC<SitBrandProps> = ({ variant = 'dark', compact = false }) => {
  const textColor = variant === 'dark' ? '#F2F6F6' : '#082A30';
  const rayColor = '#FF5A1F';
  const diamondCut = variant === 'dark' ? '#082A30' : '#FFFFFF';
  const h = compact ? 22 : 34;

  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      <svg
        width={h * 1.35}
        height={h}
        viewBox="0 0 64 46"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Left & right radiating orange SIT rays */}
        <path
          d="M32 39C24 27 14 23 3 23C10 29 18 33 27 40H32V39Z"
          fill={rayColor}
        />
        <path
          d="M32 39C40 27 50 23 61 23C54 29 46 33 37 40H32V39Z"
          fill={rayColor}
        />
        <path
          d="M30 37C23 23 18 14 14 6C20 12 25 22 31 36L30 37Z"
          fill={rayColor}
        />
        <path
          d="M34 37C41 23 46 14 50 6C44 12 39 22 33 36L34 37Z"
          fill={rayColor}
        />
        <path d="M32 2L36 28L32 38L28 28L32 2Z" fill={rayColor} />
        {/* Crisp concave base astroid diamond */}
        <path
          d="M32 26C32 32 36 35 42 35C36 35 32 38 32 44C32 38 28 35 22 35C28 35 32 32 32 26Z"
          fill={diamondCut}
        />
      </svg>
      <span
        className={`font-display font-extrabold tracking-tight ${compact ? 'text-sm' : 'text-2xl'}`}
        style={{ color: textColor }}
      >
        SIT
      </span>
    </span>
  );
};

export const SitAstroidIcon: React.FC<{ size?: number; color?: string }> = ({
  size = 16,
  color = '#FF5A1F',
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 1C12 8.2 15.8 12 23 12C15.8 12 12 15.8 12 23C12 15.8 8.2 12 1 12C8.2 12 12 8.2 12 1Z"
      fill={color}
    />
  </svg>
);

export const SitTangentMotif: React.FC<{ className?: string; strokeColor?: string }> = ({
  className = '',
  strokeColor = 'rgba(255,255,255,0.16)',
}) => (
  <svg
    viewBox="0 0 200 200"
    className={`pointer-events-none select-none ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <circle cx="52" cy="52" r="48" stroke={strokeColor} strokeWidth="1.2" />
    <circle cx="148" cy="52" r="48" stroke={strokeColor} strokeWidth="1.2" />
    <circle cx="52" cy="148" r="48" stroke={strokeColor} strokeWidth="1.2" />
    <circle cx="148" cy="148" r="48" stroke={strokeColor} strokeWidth="1.2" />
    <line x1="100" y1="0" x2="100" y2="200" stroke={strokeColor} strokeWidth="1" />
    <line x1="0" y1="100" x2="200" y2="100" stroke={strokeColor} strokeWidth="1" />
    <path
      d="M100 52C100 84 116 100 148 100C116 100 100 116 100 148C100 116 84 100 52 100C84 100 100 84 100 52Z"
      fill="#FF5A1F"
    />
  </svg>
);
