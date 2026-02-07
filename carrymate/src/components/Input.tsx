import { InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className = '', ...props }, ref) => {
    return (
      <div className="space-y-1">
        {label && (
          <label className="text-sm font-medium text-text-secondary">{label}</label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            className={`input-glass w-full ${icon ? 'pl-10' : ''} ${
              error ? 'border-accent-error' : ''
            } ${className}`}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-accent-error">{error}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
