const StatusBadge = ({ status, variant = "default" }) => {
  const variants = {
    success:
      "bg-status-success/10 dark:bg-status-success/20 text-status-success border-status-success/20 dark:border-status-success/30",
    warning:
      "bg-status-warning/10 dark:bg-status-warning/20 text-status-warning border-status-warning/20 dark:border-status-warning/30",
    danger:
      "bg-status-danger/10 dark:bg-status-danger/20 text-status-danger border-status-danger/20 dark:border-status-danger/30",
    info: "bg-status-info/10 dark:bg-status-info/20 text-status-info border-status-info/20 dark:border-status-info/30",
    default:
      "bg-admin-border/50 dark:bg-gray-700 text-text-secondary dark:text-gray-300 border-admin-border dark:border-gray-600",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors duration-300 ${variants[variant]}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
};

export default StatusBadge;
