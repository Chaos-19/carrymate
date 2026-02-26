import { Shield, CheckCircle, Star, Award } from "lucide-react";

interface StatusBadgeProps {
  type:
    | "active"
    | "verified"
    | "matched"
    | "accepted"
    | "rejected"
    | "pending"
    | "completed"
    | "expired"
    | "cancelled"
    | "trusted"
    | "rating";
  value?: string | number;
  size?: "sm" | "md";
}

export function StatusBadge({ type, value, size = "sm" }: StatusBadgeProps) {
  const configs = {
    active: {
      icon: null,
      text: "Active",
      bgClass: "bg-blue-500/20",
      textClass: "text-blue-300",
    },
    verified: {
      icon: Shield,
      text: "Verified",
      bgClass: "bg-accent-teal-bg",
      textClass: "text-accent-teal-light",
    },
    matched: {
      icon: CheckCircle,
      text: "Matched",
      bgClass: "bg-accent-teal-bg",
      textClass: "text-accent-teal-light",
    },
    pending: {
      icon: null,
      text: "Pending",
      bgClass: "bg-amber-500/20",
      textClass: "text-amber-400",
    },
    accepted: {
      icon: CheckCircle,
      text: "Accepted",
      bgClass: "bg-accent-teal-bg",
      textClass: "text-accent-teal-light",
    },
    rejected: {
      icon: null,
      text: "Rejected",
      bgClass: "bg-red-500/20",
      textClass: "text-red-400",
    },
    completed: {
      icon: CheckCircle,
      text: "Completed",
      bgClass: "bg-green-500/20",
      textClass: "text-green-400",
    },
    expired: {
      icon: null,
      text: "Expired",
      bgClass: "bg-orange-500/20",
      textClass: "text-orange-300",
    },
    cancelled: {
      icon: null,
      text: "Cancelled",
      bgClass: "bg-red-500/20",
      textClass: "text-red-400",
    },
    trusted: {
      icon: Award,
      text: "Trusted",
      bgClass: "bg-accent-teal-bg",
      textClass: "text-accent-teal-light",
    },
    rating: {
      icon: Star,
      text: value?.toString() || "0",
      bgClass: "bg-amber-500/20",
      textClass: "text-amber-400",
    },
  };

  const config = configs[type];
  const Icon = config?.icon;
  const sizeClasses =
    size === "sm" ? "text-xs px-2 py-1" : "text-sm px-3 py-1.5";

  return (
    <span
      className={`${config?.bgClass} ${config?.textClass} ${sizeClasses} font-medium rounded-full inline-flex items-center gap-1`}
    >
      {Icon && <Icon className={size === "sm" ? "w-3 h-3" : "w-4 h-4"} />}
      {config?.text}
    </span>
  );
}
