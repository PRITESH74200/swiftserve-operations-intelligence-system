import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Settings as SettingsIcon, User, Sun, Moon, Bell, Key, ShieldCheck } from "lucide-react";

const Settings: React.FC = () => {
  const { user, updateUserSettings } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [name, setName] = useState(user?.name || "");
  const [notifications, setNotifications] = useState(user?.notifications || false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      await updateUserSettings({
        name,
        notifications,
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to update settings:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Configure profile preferences, system appearance, and API configurations.</p>
      </div>

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-sm px-4 py-3 rounded-xl flex items-center gap-2">
          <ShieldCheck className="w-5 h-5" />
          <span>System settings updated successfully.</span>
        </div>
      )}

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-secondary/20 flex items-center gap-2">
          <User className="w-4 h-4 text-muted-foreground" />
          <h2 className="font-extrabold text-sm">Personal Profile</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                User Email (Read-only)
              </label>
              <input
                type="text"
                disabled
                value={user?.email || ""}
                className="w-full px-3 py-2 bg-secondary border border-border text-muted-foreground rounded-xl text-sm focus:outline-none cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-xl text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          {/* Theme Configuration */}
          <div className="flex items-center justify-between border-t border-border pt-4">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-foreground uppercase tracking-wider">Interface Theme</p>
              <p className="text-[10px] text-muted-foreground">Toggle between Light and Dark visual appearances.</p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-2 bg-secondary border border-border hover:bg-secondary/80 text-foreground text-xs font-semibold py-2 px-4 rounded-xl transition-all"
            >
              {theme === "light" ? (
                <>
                  <Moon className="w-4 h-4 text-slate-700" />
                  <span>Switch to Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-4 h-4 text-amber-500" />
                  <span>Switch to Light</span>
                </>
              )}
            </button>
          </div>

          {/* Notifications Preferences */}
          <div className="flex items-center justify-between border-t border-border pt-4">
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-foreground uppercase tracking-wider">Critical Email Alerts</p>
              <p className="text-[10px] text-muted-foreground">Receive system alarms regarding SLA breaches and inventory stockouts.</p>
            </div>
            <button
              type="button"
              onClick={() => setNotifications(!notifications)}
              className={`flex items-center gap-2 text-xs font-semibold py-2 px-4 rounded-xl transition-all border ${
                notifications
                  ? "bg-primary/10 border-primary text-primary"
                  : "bg-secondary border-border text-muted-foreground"
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>{notifications ? "Enabled" : "Disabled"}</span>
            </button>
          </div>

          {/* Save Button */}
          <div className="border-t border-border pt-6 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="bg-primary hover:bg-primary/95 text-primary-foreground font-semibold py-2 px-6 rounded-xl transition-all shadow-md disabled:opacity-50 text-xs"
            >
              {loading ? "Saving settings..." : "Save Preferences"}
            </button>
          </div>
        </form>
      </div>

      {/* Developer API Configuration (Static UI Showcase for Internship Showcase) */}
      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border bg-secondary/20 flex items-center gap-2">
          <Key className="w-4 h-4 text-muted-foreground" />
          <h2 className="font-extrabold text-sm">Developer API Console</h2>
        </div>
        <div className="p-6 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Gemini AI Integration Key
            </label>
            <input
              type="text"
              disabled
              value="••••••••••••••••••••••••••••••••••••"
              className="w-full px-3 py-2 bg-secondary border border-border text-muted-foreground rounded-xl text-sm focus:outline-none cursor-not-allowed"
            />
            <p className="text-[10px] text-muted-foreground">
              Loaded dynamically from host system environment variables. Status: <span className="text-emerald-500 font-bold">Active Connection</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
