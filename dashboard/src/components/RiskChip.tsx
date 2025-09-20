import React from 'react';

export type RiskLevel = 'green' | 'yellow' | 'red';

interface RiskChipProps {
  level: RiskLevel;
  size?: 'sm' | 'md' | 'lg';
  showGlow?: boolean;
  className?: string;
}

const riskConfig = {
  green: {
    label: 'Safe',
    icon: '✓',
    bgColor: 'bg-green-100',
    textColor: 'text-green-800',
    borderColor: 'border-green-200',
    glowColor: 'shadow-green-200/50',
    hoverBg: 'hover:bg-green-200',
    ariaLabel: 'Safe - Low risk detected'
  },
  yellow: {
    label: 'Suspicious',
    icon: '⚠',
    bgColor: 'bg-yellow-100',
    textColor: 'text-yellow-800',
    borderColor: 'border-yellow-200',
    glowColor: 'shadow-yellow-200/50',
    hoverBg: 'hover:bg-yellow-200',
    ariaLabel: 'Suspicious - Medium risk detected'
  },
  red: {
    label: 'Dangerous',
    icon: '⚡',
    bgColor: 'bg-red-100',
    textColor: 'text-red-800',
    borderColor: 'border-red-200',
    glowColor: 'shadow-red-200/50',
    hoverBg: 'hover:bg-red-200',
    ariaLabel: 'Dangerous - High risk detected'
  }
};

const sizeConfig = {
  sm: {
    padding: 'px-2 py-0.5',
    text: 'text-xs',
    height: 'h-5',
    iconSize: 'text-xs',
    minWidth: 'min-w-[3rem]'
  },
  md: {
    padding: 'px-3 py-1',
    text: 'text-sm',
    height: 'h-6',
    iconSize: 'text-sm',
    minWidth: 'min-w-[4rem]'
  },
  lg: {
    padding: 'px-4 py-1.5',
    text: 'text-base',
    height: 'h-8',
    iconSize: 'text-base',
    minWidth: 'min-w-[5rem]'
  }
};

export function RiskChip({ 
  level, 
  size = 'md', 
  showGlow = true, 
  className = '' 
}: RiskChipProps) {
  const config = riskConfig[level];
  const sizeStyles = sizeConfig[size];

  const baseClasses = [
    // Layout and positioning
    'inline-flex items-center justify-center',
    'border rounded-full',
    'font-medium',
    'transition-all duration-200 ease-in-out',
    'focus:outline-none focus:ring-2 focus:ring-offset-1',
    
    // Size-specific classes
    sizeStyles.padding,
    sizeStyles.text,
    sizeStyles.height,
    sizeStyles.minWidth,
    
    // Color and appearance
    config.bgColor,
    config.textColor,
    config.borderColor,
    config.hoverBg,
    
    // Accessibility and interaction
    'cursor-default',
    'select-none',
    
    // Focus states for accessibility
    level === 'green' && 'focus:ring-green-300',
    level === 'yellow' && 'focus:ring-yellow-300',
    level === 'red' && 'focus:ring-red-300'
  ].filter(Boolean);

  // Add glow effect if enabled
  if (showGlow) {
    baseClasses.push('shadow-md', config.glowColor);
  }

  return (
    <span
      className={`${baseClasses.join(' ')} ${className}`}
      role="status"
      aria-label={config.ariaLabel}
      title={config.ariaLabel}
      tabIndex={0} // Make focusable for keyboard navigation
    >
      <span 
        className={`${sizeStyles.iconSize} mr-1`}
        aria-hidden="true"
      >
        {config.icon}
      </span>
      <span className="font-semibold">
        {config.label}
      </span>
    </span>
  );
}

// Variants for different use cases
export function CompactRiskChip({ level, className = '' }: { level: RiskLevel; className?: string }) {
  return (
    <RiskChip 
      level={level} 
      size="sm" 
      showGlow={false}
      className={`${className}`}
    />
  );
}

export function GlowingRiskChip({ level, className = '' }: { level: RiskLevel; className?: string }) {
  return (
    <RiskChip 
      level={level} 
      size="md" 
      showGlow={true}
      className={`shadow-lg ${className}`}
    />
  );
}

export function LargeRiskChip({ level, className = '' }: { level: RiskLevel; className?: string }) {
  return (
    <RiskChip 
      level={level} 
      size="lg" 
      showGlow={true}
      className={className}
    />
  );
}

// Badge variant with count
interface RiskBadgeProps {
  level: RiskLevel;
  count?: number;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function RiskBadge({ level, count, size = 'md', className = '' }: RiskBadgeProps) {
  const config = riskConfig[level];
  const sizeStyles = sizeConfig[size];

  return (
    <span
      className={`
        inline-flex items-center justify-center
        ${sizeStyles.padding} ${sizeStyles.text} ${sizeStyles.height}
        ${config.bgColor} ${config.textColor} ${config.borderColor}
        border rounded-full font-semibold
        transition-all duration-200 ease-in-out
        shadow-sm ${config.glowColor}
        min-w-[2.5rem]
        ${className}
      `}
      role="status"
      aria-label={count ? `${config.ariaLabel} - ${count} items` : config.ariaLabel}
      title={count ? `${config.ariaLabel} - ${count} items` : config.ariaLabel}
    >
      <span className={`${sizeStyles.iconSize} ${count ? 'mr-1' : ''}`} aria-hidden="true">
        {config.icon}
      </span>
      {count !== undefined && (
        <span className="tabular-nums">
          {count}
        </span>
      )}
    </span>
  );
}

export default RiskChip;