import { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  heavy?: boolean;
  onClick?: () => void;
}

export function GlassCard({ children, className = '', heavy = false, onClick }: GlassCardProps) {
  const baseClass = heavy ? 'glass-card-heavy' : 'glass-card';
  
  return (
    <div 
      className={`${baseClass} p-4 ${className} ${onClick ? 'cursor-pointer hover:border-border-focus transition-colors' : ''}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
