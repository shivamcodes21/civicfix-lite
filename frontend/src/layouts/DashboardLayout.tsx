import React, { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileWarning,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  UserCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { useTheme } from "../context/ThemeContext";
import type { UserRole } from "../types";

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles: UserRole[];
  badge?: number;
}

const ROUTE_META: Record<string, { title: string; subtitle: string; crumb: string }> = {
  "/citizen-portal": {
    title: "Citizen Portal",
    subtitle: "Report municipal issues with photo evidence & Pune map coordinates.",
    crumb: "Citizen Portal",
  },
  "/tracking": {
    title: "Complaint Tracking",
    subtitle: "Search your complaints, inspect photos, view status history, and read admin remarks.",
    crumb: "Tracking",
  },
  "/complaints": {
    title: "Complaint Management",
    subtitle: "Inspect citizen complaints, verify photos & coordinates, and update statuses.",
    crumb: "Complaint Management",
  },
  "/map": {
    title: "Interactive Pune Map",
    subtitle: "Visualize all municipal complaints on OpenStreetMap with status filters.",
    crumb: "Interactive Map",
  },
  "/analytics": {
    title: "Admin Dashboard & Analytics",
    subtitle: "Live SQLite metrics, resolution rate, category distribution, and monthly trends.",
    crumb: "Dashboard & Analytics",
  },
  "/notifications": {
    title: "Notifications",
    subtitle: "Stay informed about complaint submissions, progress updates, and resolutions.",
    crumb: "Notifications",
  },
};

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { unreadCount } = useNotifications();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const location = useLocation();
  const navigate = useNavigate();

  const role: UserRole = user?.role || "citizen";

  const navItems: NavItem[] = [
    {
      label: "Dashboard & Analytics",
      to: "/analytics",
      icon: BarChart3,
      roles: ["admin"],
    },
    {
      label: "Complaint Management",
      to: "/complaints",
      icon: FileWarning,
      roles: ["admin"],
    },
    {
      label: "Interactive Map",
      to: "/map",
      icon: MapPin,
      roles: ["admin"],
    },
    {
      label: "Citizen Portal",
      to: "/citizen-portal",
      icon: UserCircle,
      roles: ["citizen"],
    },
    {
      label: "Track Complaints",
      to: "/tracking",
      icon: ClipboardCheck,
      roles: ["citizen"],
    },
    {
      label: "Notifications",
      to: "/notifications",
      icon: Bell,
      roles: ["citizen", "admin"],
      badge: unreadCount,
    },
  ];

  const visibleNav = navItems.filter((item) => item.roles.includes(role));

  const meta = ROUTE_META[location.pathname] || {
    title: "CivicFix Lite",
    subtitle: "Smart City Complaint Management System",
    crumb: "Dashboard",
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (!q) return;
    if (role === "admin") {
      navigate(`/complaints?search=${encodeURIComponent(q)}`);
    } else {
      navigate(`/tracking?search=${encodeURIComponent(q)}`);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F5F8FC] dark:bg-[#0B1220] text-[#0F1E36] dark:text-slate-100 transition-colors">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen flex flex-col bg-white dark:bg-[#111D32] border-r border-slate-200/80 dark:border-slate-800 transition-all duration-200 ${
          collapsed ? "w-20" : "w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3985D6] to-[#1E40AF] flex items-center justify-center text-white shadow-md shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="font-extrabold text-base tracking-tight text-[#0F1E36] dark:text-white">
                  CivicFix Lite
                </div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Smart City Portal
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
          {!collapsed && (
            <div className="px-3 mb-2 text-[11px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
              Navigation
            </div>
          )}
          <div className="space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                      isActive
                        ? "bg-[#3985D6] text-white shadow-sm shadow-[#3985D6]/30"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#0F1E36] dark:hover:text-white"
                    }`
                  }
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-2 px-2 py-0.5 text-[11px] font-bold rounded-full bg-red-500 text-white">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Bottom User Profile */}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-[#0B1220]/70">
            <div className="w-8 h-8 rounded-lg bg-[#3985D6] flex items-center justify-center text-white text-xs font-bold shrink-0">
              {user?.name
                ?.split(" ")
                .map((p) => p[0])
                .slice(0, 2)
                .join("") || "CF"}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate text-[#0F1E36] dark:text-white">
                  {user?.name}
                </div>
                <div className="text-[11px] capitalize text-slate-500 dark:text-slate-400">
                  {user?.role}
                </div>
              </div>
            )}
            <button
              onClick={() => {
                logout();
                navigate("/login");
              }}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/85 dark:bg-[#111D32]/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 lg:px-8 py-3">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span>CivicFix Lite</span>
                  <span>/</span>
                  <span className="font-medium text-[#3985D6] dark:text-[#79B8FF]">
                    {meta.crumb}
                  </span>
                </div>
                <h1 className="text-lg sm:text-xl font-bold text-[#0F1E36] dark:text-white leading-tight">
                  {meta.title}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <form onSubmit={handleSearchSubmit} className="hidden md:flex relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search ID (e.g. CF-001)..."
                  className="pl-9 pr-3 py-1.5 w-56 rounded-xl text-sm bg-slate-100 dark:bg-[#0B1220] border border-transparent focus:border-[#3985D6] outline-none text-slate-800 dark:text-slate-100"
                />
              </form>

              <button
                onClick={() => navigate("/notifications")}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-white/10"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                onClick={toggleTheme}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="w-4 h-4 text-amber-400" />
                    <span className="hidden sm:inline">Light</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-4 h-4 text-[#3985D6]" />
                    <span className="hidden sm:inline">Dark</span>
                  </>
                )}
              </button>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 hidden sm:block">
            {meta.subtitle}
          </p>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
