import React from "react";
import { CheckCircle2, Clock, Hourglass, XCircle } from "lucide-react";

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    Pending: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
    "In Progress": "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    Resolved: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
    Rejected: "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[status] || styles.Pending
      }`}
    >
      {status === "Pending" && <Hourglass className="w-3 h-3" />}
      {status === "In Progress" && <Clock className="w-3 h-3" />}
      {status === "Resolved" && <CheckCircle2 className="w-3 h-3" />}
      {status === "Rejected" && <XCircle className="w-3 h-3" />}
      {status}
    </span>
  );
};
