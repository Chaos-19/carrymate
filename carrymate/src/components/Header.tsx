import { useNavigate } from "react-router-dom";
import { ArrowLeft, Settings, Bell } from "lucide-react";

interface HeaderProps {
  title?: string;
  showBack?: boolean;
  showSettings?: boolean;
  showNotifications?: boolean;
  rightContent?: React.ReactNode;
}

export function Header({
  title,
  showBack = false,
  showSettings = false,
  showNotifications = false,
  rightContent,
}: HeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-2.5 z-20 glass-card-heavy px-4 py-3 flex items-center justify-between mx-1.5 mt-2">
      <div className="flex items-center gap-3">
        {showBack && (
          <button
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="w-10 h-10 rounded-full bg-background-glass flex items-center justify-center hover:bg-background-glass-heavy transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-text-primary" />
          </button>
        )}
        {title && (
          <h1 className="text-lg font-semibold text-text-primary">{title}</h1>
        )}
      </div>

      <div className="flex items-center gap-2">
        {showNotifications && (
          <button
            aria-label="Notifications"
            className="w-10 h-10 rounded-full bg-background-glass flex items-center justify-center hover:bg-background-glass-heavy transition-colors relative"
          >
            <Bell className="w-5 h-5 text-text-secondary" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-accent-error" />
          </button>
        )}
        {showSettings && (
          <button
            onClick={() => navigate("/profile")}
            aria-label="Open profile settings"
            className="w-10 h-10 rounded-full bg-background-glass flex items-center justify-center hover:bg-background-glass-heavy transition-colors"
          >
            <Settings className="w-5 h-5 text-text-secondary" />
          </button>
        )}
        {rightContent}
      </div>
    </header>
  );
}
