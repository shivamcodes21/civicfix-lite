import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  FileWarning,
  Hourglass,
  RotateCcw,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../services/api";
import {
  CATEGORIES,
  STATUSES,
  type CategoryStat,
  type DashboardStats,
  type MonthlyStat,
} from "../types";
import { StatusBadge } from "../components/StatusBadges";
import { ComplaintDetailModal } from "../components/ComplaintDetailModal";

const STATUS_COLORS: Record<string, string> = {
  Pending: "#EF4444",
  "In Progress": "#F59E0B",
  Resolved: "#16A36A",
  Rejected: "#64748B",
};

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [categoryStats, setCategoryStats] = useState<CategoryStat[]>([]);
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [category, setCategory] = useState("All");
  const [status, setStatus] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        category,
        status,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      };
      const [statsRes, catRes, monthRes] = await Promise.all([
        api.get<DashboardStats>("/dashboard/stats", { params }),
        api.get<{ items: CategoryStat[] }>("/dashboard/category-stats", { params }),
        api.get<{ items: MonthlyStat[] }>("/dashboard/monthly-stats", { params }),
      ]);
      setStats(statsRes.data);
      setCategoryStats(catRes.data.items);
      setMonthlyStats(monthRes.data.items);
    } finally {
      setLoading(false);
    }
  }, [category, status, dateFrom, dateTo]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const resetFilters = () => {
    setCategory("All");
    setStatus("All");
    setDateFrom("");
    setDateTo("");
  };

  if (loading && !stats) {
    return <div className="p-8 text-sm text-slate-500">Loading analytics from database...</div>;
  }

  if (!stats) {
    return <div className="p-8 text-sm text-red-500">Failed to load dashboard statistics.</div>;
  }

  const summaryCards = [
    {
      label: "Total Complaints",
      value: stats.total_complaints,
      icon: FileWarning,
      style: "text-[#3985D6] bg-[#3985D6]/10",
    },
    {
      label: "Pending Complaints",
      value: stats.pending_complaints,
      icon: Hourglass,
      style: "text-red-500 bg-red-500/10",
    },
    {
      label: "In Progress",
      value: stats.in_progress_complaints,
      icon: Clock,
      style: "text-amber-500 bg-amber-500/10",
    },
    {
      label: "Resolved Complaints",
      value: stats.resolved_complaints,
      icon: CheckCircle2,
      style: "text-emerald-600 bg-emerald-500/10",
    },
    {
      label: "Rejected Complaints",
      value: stats.rejected_complaints,
      icon: XCircle,
      style: "text-slate-500 bg-slate-500/10",
    },
    {
      label: "Resolution Rate",
      value: `${stats.resolution_percentage}%`,
      icon: TrendingUp,
      style: "text-[#3985D6] bg-[#3985D6]/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-3">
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

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>From:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>To:</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220]"
          />
        </div>

        <button
          onClick={resetFilters}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-white/5"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-4 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.style}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl font-extrabold text-[#0F1E36] dark:text-white">
                {card.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold mb-1">Monthly Complaint Trends</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Total reported vs resolved complaints grouped by month
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyStats}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#3985D6"
                  strokeWidth={2.5}
                  name="Total Reported"
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  stroke="#16A36A"
                  strokeWidth={2.5}
                  name="Resolved"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold mb-1">Status Distribution</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Breakdown across all 4 complaint statuses
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.status_distribution}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={4}
                >
                  {stats.status_distribution.map((entry) => (
                    <Cell
                      key={entry.status}
                      fill={STATUS_COLORS[entry.status] || "#3985D6"}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Distribution */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold mb-1">Complaint Category Distribution</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Live volume across municipal issue categories
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryStats}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#3985D6" radius={[6, 6, 0, 0]} name="Complaints" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Complaints & Recent Status Updates */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 p-5 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold">Recent Complaints</h3>
            <button
              onClick={() => navigate("/complaints")}
              className="text-xs font-semibold text-[#3985D6] dark:text-[#79B8FF] hover:underline"
            >
              Manage All
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="pb-2.5 font-semibold">ID</th>
                  <th className="pb-2.5 font-semibold">Issue</th>
                  <th className="pb-2.5 font-semibold">Location</th>
                  <th className="pb-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {stats.recent_complaints.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className="hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <td className="py-3 font-bold text-[#3985D6] dark:text-[#79B8FF]">
                      {c.complaint_number}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#0F1E36] dark:text-white">{c.title}</div>
                      <div className="text-[11px] text-slate-500">{c.category}</div>
                    </td>
                    <td className="py-3 text-slate-600 dark:text-slate-300">{c.location_name}</td>
                    <td className="py-3">
                      <StatusBadge status={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#16243D] border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold mb-4">Recent Status Updates</h3>
          <div className="space-y-3">
            {stats.recent_updates.map((upd) => (
              <div
                key={upd.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-[#0B1220]/70 border border-slate-200/60 dark:border-slate-800"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-[#3985D6] dark:text-[#79B8FF]">
                    {upd.complaint_number} • {upd.new_status}
                  </span>
                  <span className="text-slate-400">
                    {new Date(upd.updated_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-xs font-medium text-[#0F1E36] dark:text-white mt-1 truncate">
                  {upd.complaint_title}
                </div>
                {upd.admin_remarks && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                    {upd.admin_remarks}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <ComplaintDetailModal
        complaintId={selectedId}
        onClose={() => setSelectedId(null)}
        onUpdated={loadAnalytics}
      />
    </div>
  );
};
