import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import {
  Ticket,
  CheckCircle2,
  Clock,
  Percent,
  AlertOctagon,
  FileWarning,
  Wrench,
  Smile,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  Play,
  RotateCw,
  Database,
  Calendar,
  RefreshCw,
  CheckSquare,
  ShieldCheck,
  Info,
  Sparkles,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Cell,
  Pie,
  Legend,
  AreaChart,
  Area,
} from "recharts";
import { motion } from "framer-motion";

interface KPIs {
  openTickets: number;
  closedTickets: number;
  avgResolutionTimeHours: number;
  slaCompliancePercent: number;
  criticalInventoryCount: number;
  overdueInvoicesAmount: number;
  activeEngineers: number;
  customerSatisfaction: number;
  activeAlerts: number;
}

interface ImportSummary {
  csvFilesLoaded: number;
  equipmentRecords: number;
  technicians: number;
  workOrders: number;
  dispatchLogs: number;
  generatedInventory: number;
  generatedInvoices: number;
  generatedAlerts: number;
}

interface ChartsData {
  woPerDay: Array<{ date: string; count: number }>;
  woPerZone: Array<{ zone: string; count: number }>;
  priorityDistribution: Array<{ priority: string; count: number }>;
  monthlySla: Array<{ name: string; target: number; actual: number; compliance: number }>;
  technicianPerformance: Array<{ name: string; assigned: number; completed: number; successRate: number; avgResponse: number }>;
  invoiceStatus: Array<{ status: string; count: number; amount: number }>;
  inventoryStock: Array<{ name: string; stock: number; reorder: number; status: string }>;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

const Dashboard: React.FC = () => {
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [charts, setCharts] = useState<ChartsData | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<"ACT" | "OBSERVE" | "EXPLORE">("ACT");
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  const getGreeting = () => {
    const hr = currentTime.getHours();
    if (hr < 12) return "Good Morning";
    if (hr < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const fetchData = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const statsRes = await api.get("/dashboard");
      setKpis(statsRes.data.kpis);
      setCharts(statsRes.data.charts);
      setImportSummary(statsRes.data.dataImportSummary);

      const alertsRes = await api.get("/alerts?status=Active");
      setAlerts(alertsRes.data.slice(0, 5));
      
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    const clockTimer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(clockTimer);
  }, []);

  const handleRefresh = () => {
    fetchData(true);
  };

  const getOperationsStatus = () => {
    if (!kpis) return { label: "Healthy", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", icon: ShieldCheck };
    const hasCriticalAlerts = alerts.some(a => a.severity === "Critical");
    if (hasCriticalAlerts) {
      return { label: "Critical", color: "text-rose-500 bg-rose-500/10 border-rose-500/20", icon: AlertTriangle };
    }
    if (kpis.activeAlerts > 0) {
      return { label: "Warning", color: "text-amber-500 bg-amber-500/10 border-amber-500/20", icon: AlertOctagon };
    }
    return { label: "Healthy", color: "text-emerald-500 bg-emerald-500/10 border-emerald-500/20", icon: ShieldCheck };
  };

  // Render Skeleton Loaders
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Header Skeleton */}
        <div className="h-20 bg-secondary/40 rounded-xl" />
        {/* KPI Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-secondary/30 rounded-xl border border-border" />
          ))}
        </div>
        {/* Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 bg-secondary/30 rounded-xl border border-border" />
          <div className="h-80 bg-secondary/30 rounded-xl border border-border" />
        </div>
      </div>
    );
  }

  const opStatus = getOperationsStatus();

  const kpiList = [
    { name: "Open Tickets", value: kpis?.openTickets, icon: Ticket, color: "text-blue-500 bg-blue-500/10", desc: "Currently active field jobs" },
    { name: "Closed Tickets", value: kpis?.closedTickets, icon: CheckCircle2, color: "text-emerald-500 bg-emerald-500/10", desc: "Resolved assignments" },
    { name: "Avg Resolution Time", value: kpis?.avgResolutionTimeHours ? `${kpis.avgResolutionTimeHours} hrs` : "0 hrs", icon: Clock, color: "text-amber-500 bg-amber-500/10", desc: "Time from dispatch to closure" },
    { name: "SLA Compliance", value: kpis?.slaCompliancePercent ? `${kpis.slaCompliancePercent}%` : "100%", icon: Percent, color: "text-indigo-500 bg-indigo-500/10", desc: "Contract commitments met" },
    { name: "Critical Inventory", value: kpis?.criticalInventoryCount, icon: AlertTriangle, color: "text-rose-500 bg-rose-500/10", desc: "Parts below reorder level" },
    { name: "Overdue Invoices", value: kpis?.overdueInvoicesAmount ? `₹${kpis.overdueInvoicesAmount.toLocaleString()}` : "₹0", icon: FileWarning, color: "text-red-500 bg-red-500/10", desc: "Outstanding > 30 days" },
    { name: "Active Engineers", value: kpis?.activeEngineers, icon: Wrench, color: "text-cyan-500 bg-cyan-500/10", desc: "Technicians in field" },
    { name: "Customer Satisfaction", value: kpis?.customerSatisfaction ? `${kpis.customerSatisfaction} / 5` : "0 / 5", icon: Smile, color: "text-violet-500 bg-violet-500/10", desc: "Feedback rating average" },
  ];

  return (
    <div className="space-y-6 flex flex-col min-h-[calc(100vh-100px)]">
      {/* Welcome Header */}
      <div className="bg-card border border-border p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm relative overflow-hidden">
        <div className="space-y-1.5 z-10">
          <span className="text-xs font-bold text-primary uppercase tracking-wider">{getGreeting()}</span>
          <h1 className="text-2xl font-black tracking-tight">SwiftServe Operations Dashboard</h1>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {/* Status Indicator */}
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${opStatus.color}`}>
              <opStatus.icon className="w-3.5 h-3.5" />
              <span>Operations Status: {opStatus.label}</span>
            </div>
            {/* Active Tickets */}
            <div className="flex items-center gap-1 text-xs text-muted-foreground bg-secondary/50 px-2.5 py-1 rounded-lg border border-border font-medium">
              <Ticket className="w-3.5 h-3.5" />
              <span>Total Active Work Orders: <strong className="text-foreground">{kpis?.openTickets}</strong></span>
            </div>
          </div>
        </div>

        {/* Date Time & Refresh panel */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 z-10">
          <div className="text-left sm:text-right space-y-1 text-xs text-muted-foreground border-l-2 md:border-l-0 md:border-r-2 border-border pl-3 md:pl-0 md:pr-4">
            <p className="font-semibold text-foreground">
              {currentTime.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
            </p>
            <p className="font-bold text-foreground/80">
              {currentTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </p>
            <p className="text-[10px] text-muted-foreground">
              Last Updated: {lastUpdated.toLocaleTimeString()}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 bg-secondary hover:bg-secondary/80 disabled:opacity-50 text-foreground text-xs font-bold py-2.5 px-4 rounded-xl border border-border transition-all shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh Dashboard</span>
            </button>
            <div className="flex bg-secondary p-1 rounded-xl border border-border">
              {(["ACT", "OBSERVE", "EXPLORE"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all ${
                    mode === m
                      ? "bg-primary text-primary-foreground shadow"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiList.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.name}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: idx * 0.03 }}
              className="bg-card border border-border p-5 rounded-xl hover:shadow-sm transition-all flex items-start justify-between"
            >
              <div className="space-y-1.5">
                <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{kpi.name}</p>
                <h3 className="text-xl font-black">{kpi.value}</h3>
                <p className="text-[9px] text-muted-foreground">{kpi.desc}</p>
              </div>
              <div className={`p-2.5 rounded-xl ${kpi.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Mode Specific Contents */}
      {mode === "ACT" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Alerts Board */}
          <div className="bg-card border border-border rounded-2xl p-6 lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <AlertOctagon className="w-5 h-5 text-rose-500" />
                <h2 className="font-extrabold text-md text-foreground">Operational Alerts Board</h2>
              </div>
              <Link to="/alerts" className="text-xs font-bold text-primary flex items-center gap-0.5 hover:underline">
                <span>Alerts Center</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {alerts.length === 0 ? (
                <div className="py-12 border border-dashed border-border rounded-xl flex flex-col items-center justify-center text-center p-4">
                  <ShieldCheck className="w-8 h-8 text-emerald-500 mb-2" />
                  <p className="text-sm font-semibold text-foreground">All Systems Healthy</p>
                  <p className="text-xs text-muted-foreground mt-0.5">No active alerts. Operational parameters are within normal thresholds.</p>
                </div>
              ) : (
                alerts.map((alert) => {
                  let badgeColor = "bg-secondary text-foreground";
                  let iconColor = "text-blue-500";
                  if (alert.severity === "Critical") {
                    badgeColor = "bg-rose-500/10 text-rose-500";
                    iconColor = "text-rose-500";
                  } else if (alert.severity === "High" || alert.severity === "Medium") {
                    badgeColor = "bg-amber-500/10 text-amber-500";
                    iconColor = "text-amber-500";
                  }
                  
                  return (
                    <div
                      key={alert.id}
                      className="flex items-start gap-4 p-4 rounded-xl bg-secondary/20 border border-border hover:bg-secondary/40 transition-all"
                    >
                      <div className="p-2 rounded-lg bg-card border border-border shrink-0 mt-0.5">
                        <AlertTriangle className={`w-4 h-4 ${iconColor}`} />
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-extrabold uppercase tracking-wider bg-secondary px-2 py-0.5 rounded border border-border text-foreground">
                            {alert.type} Rule
                          </span>
                          <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded ${badgeColor}`}>
                            {alert.severity}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-foreground leading-relaxed">{alert.message}</p>
                        <p className="text-[9px] text-muted-foreground">
                          Logged: {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Data Import Summary Card */}
          <div className="space-y-6">
            {importSummary && (
              <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2 border-b border-border pb-4">
                  <Database className="w-5 h-5 text-primary" />
                  <h2 className="font-extrabold text-md">Data Ingestion Log</h2>
                </div>
                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">CSV Files Loaded</span>
                    <span className="font-bold text-foreground">{importSummary.csvFilesLoaded} files</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">Equipment Records</span>
                    <span className="font-bold text-foreground">{importSummary.equipmentRecords} items</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">Technicians Roster</span>
                    <span className="font-bold text-foreground">{importSummary.technicians} staff</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">Work Orders Ingested</span>
                    <span className="font-bold text-foreground">{importSummary.workOrders} tickets</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">Dispatch Logs Read</span>
                    <span className="font-bold text-foreground">{importSummary.dispatchLogs} log entries</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">Generated Inventory</span>
                    <span className="font-bold text-foreground">{importSummary.generatedInventory} items</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5 border-b border-border">
                    <span className="text-muted-foreground font-medium">Generated Invoices</span>
                    <span className="font-bold text-foreground">{importSummary.generatedInvoices} entries</span>
                  </div>
                  <div className="flex justify-between items-center py-1.5">
                    <span className="text-muted-foreground font-medium">Rule Engine Alerts</span>
                    <span className="font-bold text-foreground">{importSummary.generatedAlerts} alerts</span>
                  </div>
                </div>
              </div>
            )}

            {/* AI Action Card */}
            <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-primary uppercase">
                  <Sparkles className="w-4 h-4" />
                  <span>Operations AI Brief</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Generate today's morning brief summarizing active operational risks and cost priority rankings.
                </p>
              </div>
              <Link
                to="/ai-reports"
                className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold py-2.5 px-4 rounded-xl transition-all shadow-sm text-xs"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Open Operations AI</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {mode === "OBSERVE" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Charts */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="font-extrabold text-sm border-b border-border pb-4">Tickets logged per day</h3>
            <div className="h-64 w-full">
              {charts?.woPerDay.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                  <Info className="w-6 h-6 mb-1 text-muted-foreground" />
                  <span>No work orders found. Try adjusting the selected filters.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={charts?.woPerDay}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                    <Line type="monotone" dataKey="count" name="Tickets Logged" stroke="#3b82f6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="font-extrabold text-sm border-b border-border pb-4">Zone Distribution</h3>
            <div className="h-64 w-full">
              {charts?.woPerZone.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                  <Info className="w-6 h-6 mb-1 text-muted-foreground" />
                  <span>No work orders found. Try adjusting the selected filters.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts?.woPerZone}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="zone" stroke="hsl(var(--muted-foreground))" fontSize={9} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} allowDecimals={false} />
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                    <Bar dataKey="count" name="Work Orders" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="font-extrabold text-sm border-b border-border pb-4">Priority distribution</h3>
            <div className="h-64 w-full flex items-center justify-center">
              {charts?.priorityDistribution.length === 0 ? (
                <div className="h-full w-full flex flex-col items-center justify-center text-center text-xs text-muted-foreground border border-dashed border-border rounded-xl">
                  <Info className="w-6 h-6 mb-1 text-muted-foreground" />
                  <span>No work orders found. Try adjusting the selected filters.</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts?.priorityDistribution}
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      fill="#8884d8"
                      dataKey="count"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {charts?.priorityDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-sm">
            <h3 className="font-extrabold text-sm border-b border-border pb-4">Monthly SLA Target vs Actual</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts?.monthlySla}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={9} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} domain={[70, 100]} />
                  <Tooltip contentStyle={{ backgroundColor: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                  <Area type="monotone" dataKey="compliance" name="Actual compliance" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.15} />
                  <Line type="monotone" dataKey="target" name="Contract Target" stroke="#ef4444" strokeDasharray="5 5" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {mode === "EXPLORE" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Inventory Usage & low stock alerts */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 lg:col-span-2 shadow-sm">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="font-extrabold text-sm">Warehouse reserves</h2>
              <Link to="/inventory" className="text-xs font-bold text-primary hover:underline">
                Spare parts list
              </Link>
            </div>
            <div className="space-y-4">
              {charts?.inventoryStock.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-foreground">{item.name}</span>
                    <span className={item.status === "Low Stock" ? "text-rose-500 font-extrabold animate-pulse" : "text-muted-foreground font-semibold"}>
                      {item.stock} / {item.reorder}
                    </span>
                  </div>
                  <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.status === "Low Stock" ? "bg-rose-500" : "bg-primary"}`}
                      style={{ width: `${Math.min((item.stock / (item.reorder * 2)) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Invoice status overview */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 flex flex-col justify-between shadow-sm">
            <div>
              <h2 className="font-extrabold text-sm border-b border-border pb-4 mb-4">Financial statuses</h2>
              <div className="space-y-3">
                {charts?.invoiceStatus.map((status) => (
                  <div key={status.status} className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl border border-border">
                    <div>
                      <p className="text-[10px] font-bold text-muted-foreground uppercase">{status.status}</p>
                      <p className="text-md font-extrabold mt-0.5">₹{status.amount.toLocaleString()}</p>
                    </div>
                    <span className="text-[10px] font-bold bg-secondary border border-border px-2 py-0.5 rounded">
                      {status.count} bills
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <Link
              to="/invoices"
              className="w-full flex items-center justify-center gap-1 border border-border hover:bg-secondary text-foreground font-semibold py-2 px-4 rounded-xl transition-all text-xs"
            >
              <span>Audit Financial Ledgers</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground gap-4">
        <span>SwiftServe Operations Dashboard</span>
        <span>Version 1.0 | Internship Assignment</span>
      </footer>
    </div>
  );
};

export default Dashboard;
