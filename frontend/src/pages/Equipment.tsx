import React, { useEffect, useState } from "react";
import api from "../services/api";
import { Wrench, CheckCircle, AlertTriangle, AlertCircle, Calendar } from "lucide-react";

interface Customer {
  name: string;
}

interface Equipment {
  id: string;
  customerId: string;
  customer: Customer;
  equipmentName: string;
  equipmentType: string;
  status: string;
  location: string;
  installDate: string;
  lastMaintenance: string;
  nextMaintenanceDue: string;
  uptimePercent: number;
  criticalAlerts: number;
}

const Equipment: React.FC = () => {
  const [equipments, setEquipments] = useState<Equipment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEquipment = async () => {
      try {
        setLoading(true);
        const res = await api.get("/equipment");
        setEquipments(res.data);
      } catch (err) {
        console.error("Error fetching equipment:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEquipment();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Equipment Assets Register</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor customer hardware assets, historical uptime health, failure alerts, and maintenance windows.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground text-sm">
          Loading assets database...
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold">
                  <th className="p-4">Asset ID</th>
                  <th className="p-4">Equipment Name</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Owner / Customer</th>
                  <th className="p-4">Zone</th>
                  <th className="p-4">Operational Status</th>
                  <th className="p-4">Uptime %</th>
                  <th className="p-4">Last Service</th>
                  <th className="p-4">Next Due Date</th>
                  <th className="p-4 text-center">Alerts Log</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {equipments.map((eq) => (
                  <tr key={eq.id} className="hover:bg-secondary/20 transition-all">
                    <td className="p-4 font-bold">{eq.id}</td>
                    <td className="p-4 font-semibold">{eq.equipmentName}</td>
                    <td className="p-4 text-muted-foreground">{eq.equipmentType}</td>
                    <td className="p-4 font-medium">{eq.customer?.name}</td>
                    <td className="p-4 text-muted-foreground">{eq.location}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 font-medium">
                        {eq.status === "Active" ? (
                          <CheckCircle className="w-4 h-4 text-emerald-500" />
                        ) : eq.status === "Degraded" ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-rose-500" />
                        )}
                        <span>{eq.status}</span>
                      </div>
                    </td>
                    <td className="p-4 font-bold">
                      <span className={eq.uptimePercent < 95 ? "text-rose-500" : "text-foreground"}>
                        {eq.uptimePercent}%
                      </span>
                    </td>
                    <td className="p-4 text-muted-foreground">{new Date(eq.lastMaintenance).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                        <span>{new Date(eq.nextMaintenanceDue).toLocaleDateString()}</span>
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      {eq.criticalAlerts > 0 ? (
                        <span className="inline-block text-xs font-bold text-rose-600 bg-rose-500/10 px-2 py-0.5 rounded">
                          {eq.criticalAlerts} critical
                        </span>
                      ) : (
                        <span className="inline-block text-xs font-semibold text-muted-foreground bg-secondary px-2 py-0.5 rounded">
                          0 alerts
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Equipment;
