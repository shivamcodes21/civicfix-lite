import React, { useState } from "react";
import { Bell, CheckCheck, Eye } from "lucide-react";
import { useNotifications } from "../context/NotificationContext";
import { ComplaintDetailModal } from "../components/ComplaintDetailModal";

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [selectedComplaintId, setSelectedComplaintId] = useState<number | null>(null);

  const visible =
    filter === "unread" ? notifications.filter((n) => !n.read_status) : notifications;

  const handleOpenComplaint = async (notifId: number, complaintId: number, isRead: boolean) => {
    if (!isRead) {
      await markAsRead(notifId);
    }
    setSelectedComplaintId(complaintId);
  };

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#3985D6]/15 text-[#3985D6] flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold">Notification Center</h2>
            <p className="text-xs text-slate-500">{unreadCount} unread notification(s)</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              filter === "all"
                ? "bg-[#3985D6] text-white"
                : "bg-slate-100 dark:bg-[#0B1220] text-slate-600 dark:text-slate-300"
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              filter === "unread"
                ? "bg-[#3985D6] text-white"
                : "bg-slate-100 dark:bg-[#0B1220] text-slate-600 dark:text-slate-300"
            }`}
          >
            Unread ({unreadCount})
          </button>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#16A36A] text-white"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
            No notifications to display.
          </div>
        ) : (
          visible.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.read_status
                  ? "bg-white dark:bg-[#16243D] border-slate-200/80 dark:border-slate-800"
                  : "bg-sky-50/70 dark:bg-[#16243D] border-[#3985D6]/50 shadow-sm"
              }`}
            >
              <div
                className="space-y-1 cursor-pointer flex-1"
                onClick={() =>
                  n.complaint_id && handleOpenComplaint(n.id, n.complaint_id, n.read_status)
                }
              >
                <div className="flex flex-wrap items-center gap-2">
                  {!n.read_status && <span className="w-2 h-2 rounded-full bg-[#3985D6]" />}
                  {n.complaint_number && (
                    <span className="text-xs font-bold text-[#3985D6] dark:text-[#79B8FF]">
                      {n.complaint_number}
                    </span>
                  )}
                  {n.complaint_title && (
                    <span className="font-bold text-sm text-[#0F1E36] dark:text-white">
                      {n.complaint_title}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                <div className="text-[11px] text-slate-400">
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {n.complaint_id && (
                  <button
                    onClick={() => handleOpenComplaint(n.id, n.complaint_id!, n.read_status)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:border-[#3985D6]"
                  >
                    <Eye className="w-3.5 h-3.5" /> Open Complaint
                  </button>
                )}
                {!n.read_status && (
                  <button
                    onClick={() => markAsRead(n.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#3985D6]/15 text-[#3985D6] dark:text-[#79B8FF] text-xs font-semibold"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <ComplaintDetailModal
        complaintId={selectedComplaintId}
        onClose={() => setSelectedComplaintId(null)}
      />
    </div>
  );
};
