import React, { useEffect, useState } from "react";
import api from "../services/api";
import { AlertOctagon, CheckCircle2, AlertTriangle, Check, RefreshCw, Info } from "lucide-react";

interface Alert {
  id: string;
  type: string;
  severity: string;
  message: string;
  status: string;
  createdAt: string;
}

const Alerts: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("Active");

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/alerts?status=${statusFilter}`);
      setAlerts(res.data);
    } catch (err) {
      console.error("Error fetching alerts:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [statusFilter]);

  const handleAcknowledge = async (id: string) => {
    try {
      await api.put(`/alerts/${id}/acknowledge`);
      fetchAlerts();
    } catch (err) {
      console.error("Error acknowledging alert:", err);
    }
  };

  const handleResolve = async (id: string) => {
    try {
      await api.put(`/alerts/${id}/resolve`);
      fetchAlerts();
    } catch (err) {
      console.error("Error resolving alert:", err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Operations Control Center</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time alerts triggered automatically by SwiftServe operational compliance rules.
          </p>
        </div>

        {/* Filter Tab buttons */}
        <div className="flex bg-secondary/50 p-1 rounded-xl border border-border">
          {["Active", "Acknowledged", "Resolved"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all ${
                statusFilter === status
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-24 bg-secondary/30 rounded-2xl border border-border" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <div className="py-20 text-center text-muted-foreground text-sm bg-card border border-border rounded-xl flex flex-col items-center justify-center p-4">
          <Info className="w-8 h-8 text-muted-foreground mb-2" />
          <p className="font-semibold text-foreground">No alerts logged in the system.</p>
          <p className="text-xs text-muted-foreground mt-0.5">Try adjusting the selected filters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => {
            // Three levels of Alert UI:
            // 1. Critical (Red) - Active alert with Critical severity
            // 2. Warning (Yellow) - Active/Acknowledged alert with Medium/High severity
            // 3. Healthy (Green) - Resolved alert
            let levelColor = "";
            let IconComponent = AlertOctagon;
            let levelLabel = "";

            if (alert.status === "Resolved") {
              levelColor = "border-l-4 border-l-emerald-500 bg-emerald-500/5 text-emerald-600 dark:text-emerald-500";
              IconComponent = CheckCircle2;
              levelLabel = "Healthy";
            } else if (alert.severity === "Critical") {
              levelColor = "border-l-4 border-l-destructive bg-destructive/5 text-destructive-foreground";
              IconComponent = AlertOctagon;
              levelLabel = "Critical";
            } else {
              levelColor = "border-l-4 border-l-amber-500 bg-amber-500/5 text-amber-600 dark:text-amber-500";
              IconComponent = AlertTriangle;
              levelLabel = "Warning";
            }

            return (
              <div
                key={alert.id}
                className={`bg-card border border-border rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm transition-all hover:shadow-md ${levelColor}`}
              >
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-secondary/60 rounded-xl border border-border mt-0.5 shrink-0">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider bg-secondary px-2.5 py-0.5 rounded border border-border text-foreground">
                        {alert.type} Rule
                      </span>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider bg-secondary px-2.5 py-0.5 rounded border border-border text-foreground">
                        Status: {alert.status}
                      </span>
                      <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-card border border-border">
                        {levelLabel} Level
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-foreground leading-relaxed">{alert.message}</p>
                    <p className="text-[9px] text-muted-foreground font-medium">
                      Triggered at {new Date(alert.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                {alert.status !== "Resolved" && (
                  <div className="flex items-center gap-2 self-end md:self-center">
                    {alert.status === "Active" && (
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        className="flex items-center gap-1.5 border border-border hover:bg-secondary text-foreground text-xs font-semibold py-2 px-3.5 rounded-xl transition-all"
                      >
                        <span>Acknowledge</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleResolve(alert.id)}
                      className="flex items-center gap-1 bg-primary hover:bg-primary/95 text-primary-foreground text-xs font-semibold py-2 px-3.5 rounded-xl transition-all shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Resolve</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Alerts;
