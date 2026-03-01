import { TextareaHTMLAttributes, forwardRef, useId } from 'react';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, error, className = '', ...props }, ref) => {
    const generatedId = useId();
    const textAreaId = props.id || generatedId;

    return (
      <div className="space-y-1">
        {label && (
          <label htmlFor={textAreaId} className="text-sm font-medium text-text-secondary">
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={textAreaId}
          className={`input-glass w-full min-h-[100px] resize-none ${
            error ? 'border-accent-error' : ''
          } ${className}`}
          {...props}
        />
        {error && <p className="text-xs text-accent-error">{error}</p>}
      </div>
    );
  }
);

TextArea.displayName = 'TextArea';
