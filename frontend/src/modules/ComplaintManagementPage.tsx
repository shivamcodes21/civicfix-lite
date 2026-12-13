import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Eye, Filter, MapPin, RefreshCw, Search } from "lucide-react";
import { api, resolveMediaUrl } from "../services/api";
import { CATEGORIES, STATUSES, type Complaint } from "../types";
import { StatusBadge } from "../components/StatusBadges";
import { CityComplaintsMap } from "../components/LeafletMapPicker";
import { ComplaintDetailModal } from "../components/ComplaintDetailModal";

export const ComplaintManagementPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(true);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: Complaint[] }>("/complaints", {
        params: {
          search: search || undefined,
          category,
          status,
        },
      });
      setComplaints(res.data.items);
    } finally {
      setLoading(false);
    }
  }, [search, category, status]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

  return (
    <div className="space-y-5">
      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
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
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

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
          onClick={() => setShowMap((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
            showMap
              ? "border-[#3985D6] bg-[#3985D6]/10 text-[#3985D6] dark:text-[#79B8FF]"
              : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          {showMap ? "Hide Map" : "Show Map"}
        </button>

        <button
          onClick={loadComplaints}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#3985D6] text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* Embedded Interactive Map */}
      {showMap && (
        <div className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#0F1E36] dark:text-white">
              Live Pune Complaints Map ({complaints.length} pin{complaints.length === 1 ? "" : "s"})
            </span>
            <div className="flex flex-wrap items-center gap-4 text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#EF4444]" /> Pending
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#F59E0B]" /> In Progress
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#16A36A]" /> Resolved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#64748B]" /> Rejected
              </span>
            </div>
          </div>
          <CityComplaintsMap
            complaints={complaints}
            onSelectComplaint={(id) => setSelectedId(id)}
            heightClass="h-80"
          />
        </div>
      )}

      {/* Complaints Table */}
      <div className="rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Filter className="w-3.5 h-3.5" /> Showing {complaints.length} complaint(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#0B1220]/60 text-slate-500 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3">Complaint ID</th>
                <th className="px-4 py-3">Photo</th>
                <th className="px-4 py-3">Issue & Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Citizen</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Loading complaints...
                  </td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No matching complaints found.
                  </td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition">
                    <td className="px-4 py-3 font-bold text-[#3985D6] dark:text-[#79B8FF] whitespace-nowrap">
                      {c.complaint_number}
                    </td>
                    <td className="px-4 py-3">
                      {c.photo_path ? (
                        <img
                          src={resolveMediaUrl(c.photo_path)}
                          alt={c.title}
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400">No photo</span>
                      )}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <div className="font-semibold text-[#0F1E36] dark:text-white truncate">
                        {c.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{c.location_name}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {c.category}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0F1E36] dark:text-white">
                        {c.citizen_name}
                      </div>
                      <div className="text-[11px] text-slate-500">{c.citizen_email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setSelectedId(c.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#3985D6] font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ComplaintDetailModal
        complaintId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={loadComplaints}
      />
    </div>
  );
};
