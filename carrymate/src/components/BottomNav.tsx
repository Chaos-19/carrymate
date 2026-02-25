import { NavLink, useLocation } from "react-router-dom";
import { Home, Search, Plus, MessageCircle, User, Bell } from "lucide-react";
import { useNotifications } from "../hooks/useNotifications";

export function BottomNav() {
  const location = useLocation();
  const { unreadCount } = useNotifications();

  const navItems = [
    { path: "/", icon: Home, label: "Home" },
    { path: "/search", icon: Search, label: "Search" },
    { path: "/post", icon: Plus, label: "Post" },
    { path: "/chat", icon: MessageCircle, label: "Chat" },
    { path: "/notifications", icon: Bell, label: "Alerts" },
    { path: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="bottom-nav safe-bottom z-50">
      <div className="flex justify-around items-center max-w-md mx-auto">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = location.pathname === path;
          return (
            <NavLink
              key={path}
              to={path}
              className={`nav-item ${isActive ? "active" : ""}`}
            >
              {path === "/post" ? (
                <div className="w-12 h-12 rounded-full gradient-button flex items-center justify-center -mt-6 shadow-glow-purple">
                  <Icon className="w-6 h-6" />
                </div>
              ) : (
                <>
                  <div className="relative">
                    <Icon
                      className={`w-6 h-6 ${
                        isActive
                          ? "stroke-accent-purple"
                          : "stroke-text-secondary"
                      }`}
                      style={
                        isActive
                          ? {
                              stroke: "url(#nav-gradient)",
                            }
                          : undefined
                      }
                    />
                    {path === "/notifications" && unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] rounded-full bg-accent-purple text-white text-[8px] font-bold flex items-center justify-center px-0.5">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </div>
                  <span className="text-xs mt-1">{label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
      {/* SVG gradient definition */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="nav-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>
      </svg>
    </nav>
  );
}
