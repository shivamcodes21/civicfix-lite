import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { api } from "../services/api";
import { CATEGORIES, STATUSES, type Complaint } from "../types";
import { CityComplaintsMap } from "../components/LeafletMapPicker";
import { ComplaintDetailModal } from "../components/ComplaintDetailModal";

export const InteractiveMapPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [category, setCategory] = useState("All");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const loadMapData = useCallback(async () => {
    const res = await api.get<{ items: Complaint[] }>("/complaints", {
      params: { search: search || undefined, status, category },
    });
    setComplaints(res.data.items);
  }, [search, status, category]);

  useEffect(() => {
    loadMapData();
  }, [loadMapData]);

  return (
    <div className="space-y-5">
      <div className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Pune locality, title, or CF-ID..."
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

          <button
            onClick={loadMapData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#3985D6] text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh ({complaints.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-300 pt-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#EF4444]" /> Red: Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#F59E0B]" /> Orange: In Progress
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#16A36A]" /> Green: Resolved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-[#64748B]" /> Grey: Rejected
          </span>
        </div>
      </div>

      <div className="p-3 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <CityComplaintsMap
          complaints={complaints}
          onSelectComplaint={(id) => setSelectedId(id)}
          heightClass="h-[580px]"
        />
      </div>

      <ComplaintDetailModal
        complaintId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={loadMapData}
      />
    </div>
  );
};
