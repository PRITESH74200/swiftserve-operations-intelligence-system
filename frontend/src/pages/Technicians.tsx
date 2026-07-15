import React, { useEffect, useState } from "react";
import api from "../services/api";
import { Users, Shield, MapPin, CheckSquare, Award } from "lucide-react";

interface Technician {
  id: string;
  name: string;
  location: string;
  status: string;
  skills: string;
  totalAssignments: number;
  completedAssignments: number;
  avgResponseTimeHours: number;
}

const Technicians: React.FC = () => {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTechnicians = async () => {
      try {
        setLoading(true);
        const res = await api.get("/technicians");
        setTechnicians(res.data);
      } catch (err) {
        console.error("Error fetching technicians:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchTechnicians();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Field Engineering Roster</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor service technicians, deployment availability, capabilities, and workload statistics.
        </p>
      </div>

      {loading ? (
        <div className="py-20 text-center text-muted-foreground text-sm">
          Loading technicians directory...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {technicians.map((t) => {
            const successRate = t.totalAssignments > 0 ? Math.round((t.completedAssignments / t.totalAssignments) * 100) : 0;
            return (
              <div
                key={t.id}
                className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-all relative overflow-hidden"
              >
                {/* Status Indicator */}
                <div className="absolute top-6 right-6">
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                      t.status === "Active"
                        ? "bg-emerald-500/10 text-emerald-500"
                        : "bg-rose-500/10 text-rose-500"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="space-y-4">
                  {/* Name and ID */}
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                      {t.name.split(" ").map((n) => n[0]).join("")}
                    </div>
                    <div>
                      <h3 className="font-extrabold text-foreground">{t.name}</h3>
                      <p className="text-xs text-muted-foreground">{t.id}</p>
                    </div>
                  </div>

                  {/* Location Info */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span>Zone: {t.location}</span>
                  </div>

                  {/* Skills tags */}
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Capabilities</span>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {t.skills.split(",").map((skill) => (
                        <span
                          key={skill.trim()}
                          className="text-[10px] bg-secondary text-foreground px-2 py-0.5 rounded font-medium border border-border"
                        >
                          {skill.trim()}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Divider */}
                  <hr className="border-border" />

                  {/* Performance metrics */}
                  <div className="grid grid-cols-2 gap-4 text-center">
                    <div className="bg-secondary/40 p-2.5 rounded-xl border border-border">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Avg Response</p>
                      <p className="text-sm font-black mt-1 text-foreground">{t.avgResponseTimeHours} hrs</p>
                    </div>
                    <div className="bg-secondary/40 p-2.5 rounded-xl border border-border">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Assignments</p>
                      <p className="text-sm font-black mt-1 text-foreground">{t.completedAssignments} / {t.totalAssignments}</p>
                    </div>
                  </div>

                  {/* Success Rate Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-muted-foreground">Success Rate</span>
                      <span className="text-primary">{successRate}%</span>
                    </div>
                    <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all"
                        style={{ width: `${successRate}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Technicians;
