import { ButtonHTMLAttributes, ReactNode } from 'react';
import { LoadingSpinner } from './LoadingScreen';

interface GradientButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
  fullWidth?: boolean;
}

export function GradientButton({
  children,
  loading = false,
  variant = 'primary',
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: GradientButtonProps) {
  const baseStyles = 'font-bold rounded-md h-12 px-6 transition-all duration-200 flex items-center justify-center gap-2';
  
  const variants = {
    primary: 'gradient-button',
    secondary: 'bg-background-glass border border-border-distinct text-text-primary hover:bg-background-glass-heavy',
    outline: 'bg-transparent border border-border-distinct text-text-primary hover:border-accent-purple',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <LoadingSpinner size="sm" />
          <span>Loading...</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
