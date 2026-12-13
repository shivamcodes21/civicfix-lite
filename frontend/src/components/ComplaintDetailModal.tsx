import React, { useEffect, useState } from "react";
import { CheckCircle2, Clock, Mail, MapPin, User as UserIcon, X } from "lucide-react";
import { api, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { STATUSES, type Complaint, type ComplaintStatus } from "../types";
import { StatusBadge } from "./StatusBadges";

interface ComplaintDetailModalProps {
  complaintId: number | null;
  onClose: () => void;
  onUpdated?: () => void;
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  complaintId,
  onClose,
  onUpdated,
}) => {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [nextStatus, setNextStatus] = useState<ComplaintStatus>("In Progress");
  const [adminRemarks, setAdminRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!complaintId) {
      setComplaint(null);
      return;
    }
    setLoading(true);
    setError("");
    setSuccessMsg("");
    api
      .get<{ complaint: Complaint }>(`/complaints/${complaintId}`)
      .then((res) => {
        setComplaint(res.data.complaint);
        setNextStatus(res.data.complaint.status);
        setAdminRemarks("");
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load complaint details"))
      .finally(() => setLoading(false));
  }, [complaintId]);

  if (!complaintId) return null;

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    setSubmitting(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await api.put<{ complaint: Complaint }>(
        `/complaints/${complaint.id}/status`,
        {
          status: nextStatus,
          admin_remarks: adminRemarks.trim() || undefined,
        }
      );
      setComplaint(res.data.complaint);
      setAdminRemarks("");
      setSuccessMsg(`Complaint status updated to ${res.data.complaint.status}.`);
      await refreshNotifications();
      onUpdated?.();
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to update complaint status");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200 dark:border-slate-700/80 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-white/95 dark:bg-[#16243D]/95 backdrop-blur border-b border-slate-200 dark:border-slate-700/70">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-bold text-[#3985D6] dark:text-[#79B8FF]">
                {complaint?.complaint_number || "Loading..."}
              </span>
              {complaint && <StatusBadge status={complaint.status} />}
              {complaint && (
                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#0B1220] text-slate-600 dark:text-slate-300 font-medium">
                  {complaint.category}
                </span>
              )}
            </div>
            <h3 className="text-lg font-bold text-[#0F1E36] dark:text-white mt-0.5">
              {complaint?.title || "Complaint Details"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {loading && <p className="text-sm text-slate-500">Loading complaint details...</p>}
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-sm text-red-600 dark:text-red-400">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{successMsg}</span>
            </div>
          )}

          {complaint && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="md:col-span-2 space-y-5">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220]/70 border border-slate-200/80 dark:border-slate-700/60">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Complaint Description
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {complaint.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#3985D6]" />
                      {complaint.location_name}
                    </span>
                    <span className="font-mono">
                      Coordinates: {complaint.latitude.toFixed(5)}, {complaint.longitude.toFixed(5)}
                    </span>
                  </div>
                </div>

                {/* Uploaded Photograph */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Uploaded Photograph
                  </h4>
                  {complaint.photo_path ? (
                    <a
                      href={resolveMediaUrl(complaint.photo_path)}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900"
                    >
                      <img
                        src={resolveMediaUrl(complaint.photo_path)}
                        alt={complaint.title}
                        className="w-full max-h-64 object-cover"
                      />
                    </a>
                  ) : (
                    <div className="p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xs text-slate-500 text-center">
                      No photograph was attached to this complaint.
                    </div>
                  )}
                </div>

                {/* Status History */}
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Status Update History
                  </h4>
                  <div className="space-y-3 border-l-2 border-slate-200 dark:border-slate-700 pl-4 ml-1.5">
                    {(complaint.updates || []).map((upd) => (
                      <div key={upd.id} className="relative">
                        <span className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-[#3985D6] dark:bg-[#79B8FF]" />
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-[#0F1E36] dark:text-white">
                            {upd.previous_status
                              ? `${upd.previous_status} → ${upd.new_status}`
                              : `Submitted (${upd.new_status})`}
                          </span>
                          <span className="text-slate-400">
                            {new Date(upd.updated_at).toLocaleString()}
                          </span>
                        </div>
                        {upd.admin_remarks && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {upd.admin_remarks}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Citizen Info & Admin Status Update */}
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B1220]/70 border border-slate-200/80 dark:border-slate-700/60 space-y-3 text-sm">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Citizen & Metadata
                  </div>
                  <div className="flex items-start gap-2">
                    <UserIcon className="w-4 h-4 text-[#3985D6] mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500">Submitted By</div>
                      <div className="font-semibold text-[#0F1E36] dark:text-white">
                        {complaint.citizen_name || "Citizen"}
                      </div>
                    </div>
                  </div>
                  {complaint.citizen_email && (
                    <div className="flex items-start gap-2">
                      <Mail className="w-4 h-4 text-[#3985D6] mt-0.5" />
                      <div>
                        <div className="text-xs text-slate-500">Email</div>
                        <div className="text-xs text-slate-700 dark:text-slate-300 break-all">
                          {complaint.citizen_email}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-2">
                    <Clock className="w-4 h-4 text-[#3985D6] mt-0.5" />
                    <div>
                      <div className="text-xs text-slate-500">Submitted On</div>
                      <div className="text-xs text-slate-700 dark:text-slate-300">
                        {new Date(complaint.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  {complaint.latest_remarks && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                      <div className="text-xs text-slate-500">Latest Admin Remarks</div>
                      <div className="text-xs text-slate-800 dark:text-slate-200 mt-0.5">
                        {complaint.latest_remarks}
                      </div>
                    </div>
                  )}
                </div>

                {user?.role === "admin" && (
                  <form
                    onSubmit={handleStatusUpdate}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111D32] space-y-3"
                  >
                    <div className="text-xs font-bold uppercase tracking-wider text-[#3985D6] dark:text-[#79B8FF]">
                      Update Complaint Status
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                        New Status
                      </label>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value as ComplaintStatus)}
                        className="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] text-[#0F1E36] dark:text-white"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-300">
                        Administrative Remarks
                      </label>
                      <textarea
                        rows={3}
                        value={adminRemarks}
                        onChange={(e) => setAdminRemarks(e.target.value)}
                        placeholder="Add inspection notes, action taken, or rejection reason..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] text-[#0F1E36] dark:text-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold bg-[#3985D6] hover:bg-blue-600 text-white shadow-sm transition disabled:opacity-60"
                    >
                      {submitting ? "Saving Update..." : "Save Status Update"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
