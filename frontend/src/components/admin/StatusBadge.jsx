const StatusBadge = ({ status, variant = "default" }) => {
  const variants = {
    success:
      "bg-status-success/10 text-status-success border-status-success/20",
    warning:
      "bg-status-warning/10 text-status-warning border-status-warning/20",
    danger: "bg-status-danger/10 text-status-danger border-status-danger/20",
    info: "bg-status-info/10 text-status-info border-status-info/20",
    default: "bg-admin-border text-text-secondary border-admin-border",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border ${variants[variant]}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
};

export default StatusBadge;
