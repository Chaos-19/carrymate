import { Package, Briefcase } from 'lucide-react';

interface ModeToggleProps {
  mode: 'sender' | 'traveler';
  onChange: (mode: 'sender' | 'traveler') => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="bg-black/30 rounded-full p-1 flex">
      <button
        onClick={() => onChange('sender')}
        className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-full transition-all duration-200 ${
          mode === 'sender'
            ? 'bg-background-glass border border-border-distinct text-text-primary'
            : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        <Package className="w-5 h-5" />
        <span className="font-medium">Send Luggage</span>
      </button>
      <button
        onClick={() => onChange('traveler')}
        className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-full transition-all duration-200 ${
          mode === 'traveler'
            ? 'bg-background-glass border border-border-distinct text-text-primary'
            : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        <Briefcase className="w-5 h-5" />
        <span className="font-medium">Carry Luggage</span>
      </button>
    </div>
  );
}
