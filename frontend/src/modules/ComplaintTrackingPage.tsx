import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Clock, Eye, MapPin, RefreshCw, Search } from "lucide-react";
import { api, resolveMediaUrl } from "../services/api";
import { STATUSES, type Complaint } from "../types";
import { StatusBadge } from "../components/StatusBadges";
import { ComplaintDetailModal } from "../components/ComplaintDetailModal";

export const ComplaintTrackingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [status, setStatus] = useState("All");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: Complaint[] }>("/complaints/my", {
        params: {
          search: search || undefined,
          status,
        },
      });
      setComplaints(res.data.items);
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <div className="space-y-5">
      {/* Search & Status Filter */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by complaint ID (e.g. CF-001) or title..."
            className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <button
          onClick={loadComplaints}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#3985D6] text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Complaint Cards */}
      {loading ? (
        <div className="p-8 text-sm text-slate-500">Loading your complaints...</div>
      ) : complaints.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          No complaints match your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {complaints.map((c) => (
            <div
              key={c.id}
              className="p-5 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#3985D6] dark:text-[#79B8FF]">
                    {c.complaint_number}
                  </span>
                  <StatusBadge status={c.status} />
                </div>

                <div className="flex gap-3">
                  {c.photo_path && (
                    <img
                      src={resolveMediaUrl(c.photo_path)}
                      alt={c.title}
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-bold text-sm text-[#0F1E36] dark:text-white">
                      {c.title}
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Category: <span className="font-medium">{c.category}</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#3985D6] shrink-0" />
                      <span className="truncate">{c.location_name}</span>
                    </div>
                  </div>
                </div>

                {c.latest_remarks && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1220]/70 border border-slate-200/70 dark:border-slate-700/60 text-xs">
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      Admin Remarks:{" "}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200">{c.latest_remarks}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Updated {new Date(c.updated_at).toLocaleDateString()}
                </span>
                <button
                  onClick={() => setSelectedId(c.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3985D6]/10 text-[#3985D6] dark:text-[#79B8FF] font-semibold hover:bg-[#3985D6]/20"
                >
                  <Eye className="w-3.5 h-3.5" /> View History & Photo
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ComplaintDetailModal
        complaintId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={loadComplaints}
      />
    </div>
  );
};
