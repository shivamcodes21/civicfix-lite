import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const DEMO_ACCOUNTS = [
  {
    label: "Administrator",
    email: "admin@civicfix.in",
    pass: "Admin@123",
    desc: "Manage complaints, interactive Pune map & live analytics",
  },
  {
    label: "Citizen",
    email: "ananya.kulkarni@civicfix.in",
    pass: "Citizen@123",
    desc: "Submit issues with photo & map pin & track notifications",
  },
];

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user =
        mode === "login"
          ? await login(email.trim(), password)
          : await register({
              name: name.trim(),
              email: email.trim(),
              password,
            });
      if (user.role === "admin") {
        navigate("/analytics");
      } else {
        navigate("/citizen-portal");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Authentication failed. Please check credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (demoEmail: string, demoPass: string) => {
    setMode("login");
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F8FC] dark:bg-[#0B1220] text-[#0F1E36] dark:text-white">
      {/* Left Hero Panel */}
      <div className="lg:w-1/2 bg-gradient-to-br from-[#0F1E36] via-[#111D32] to-[#1E3A8A] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3985D6] flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-xl tracking-tight">CivicFix</div>
              <div className="text-xs text-sky-200">Smart City Complaint Management System</div>
            </div>
          </div>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 transition"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <div className="my-10 space-y-6 max-w-lg">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-sky-200">
            <Sparkles className="w-3.5 h-3.5 text-[#79B8FF]" />
            CivicFix Lite • Municipal Issue Reporting & Tracking
          </div>
          <h1 className="text-3xl lg:text-4xl font-extrabold leading-tight">
            Transparent civic issue resolution from citizen report to municipal closure.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Built with React, TypeScript, Flask, SQLite, Leaflet OpenStreetMap, and Recharts
            analytics for streamlined municipal grievance management.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              "Citizen Photo Reporting",
              "Interactive Pune Map",
              "Admin Analytics Dashboard",
              "Live Status Notifications",
            ].map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs text-sky-100">
                <CheckCircle2 className="w-4 h-4 text-[#16A36A] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-400">
          IBM DevOps & Software Engineering Capstone • CivicFix Lite
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="bg-white dark:bg-[#16243D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8">
            <div className="flex rounded-xl p-1 bg-slate-100 dark:bg-[#0B1220] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError("");
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  mode === "login"
                    ? "bg-white dark:bg-[#16243D] text-[#3985D6] dark:text-[#79B8FF] shadow-sm"
                    : "text-slate-500"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError("");
                }}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  mode === "register"
                    ? "bg-white dark:bg-[#16243D] text-[#3985D6] dark:text-[#79B8FF] shadow-sm"
                    : "text-slate-500"
                }`}
              >
                Citizen Register
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ananya Kulkarni"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] outline-none focus:border-[#3985D6]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@civicfix.in"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] outline-none focus:border-[#3985D6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1220] outline-none focus:border-[#3985D6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl font-semibold text-sm bg-[#3985D6] hover:bg-blue-600 text-white shadow-md shadow-[#3985D6]/25 transition disabled:opacity-60"
              >
                {submitting
                  ? "Authenticating..."
                  : mode === "login"
                  ? "Sign In to CivicFix"
                  : "Create Citizen Account"}
              </button>
            </form>
          </div>

          {/* Demo Accounts Quick-Fill */}
          <div className="bg-white dark:bg-[#16243D] rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2.5">
              Quick Demo Credentials (Click to Fill)
            </div>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => quickFill(acc.email, acc.pass)}
                  className="w-full text-left px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-700/70 hover:border-[#3985D6] hover:bg-sky-50/50 dark:hover:bg-white/5 transition flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-xs font-bold text-[#0F1E36] dark:text-white">
                      {acc.label}{" "}
                      <span className="font-normal text-slate-500">({acc.email})</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{acc.desc}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#3985D6] dark:text-[#79B8FF] shrink-0">
                    Use
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
