import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { useTheme } from "./ThemeContext";

interface User {
  id: string;
  email: string;
  name: string;
  theme: "light" | "dark";
  notifications: boolean;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateUserSettings: (settings: { name?: string; theme?: "light" | "dark"; notifications?: boolean }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("swiftserve_token"));
  const [loading, setLoading] = useState(true);
  const { setThemeDirectly } = useTheme();

  useEffect(() => {
    const fetchUser = async () => {
      if (token) {
        try {
          const res = await api.get("/auth/me");
          setUser(res.data);
          setThemeDirectly(res.data.theme);
        } catch (err) {
          console.error("Fetch user error:", err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchUser();
  }, [token]);

  const login = async (email: string, password: string) => {
    const res = await api.post("/auth/login", { email, password });
    const { token: userToken, user: userData } = res.data;
    localStorage.setItem("swiftserve_token", userToken);
    localStorage.setItem("swiftserve_user", JSON.stringify(userData));
    setToken(userToken);
    setUser(userData);
    setThemeDirectly(userData.theme);
  };

  const register = async (email: string, password: string, name: string) => {
    const res = await api.post("/auth/register", { email, password, name });
    const { token: userToken, user: userData } = res.data;
    localStorage.setItem("swiftserve_token", userToken);
    localStorage.setItem("swiftserve_user", JSON.stringify(userData));
    setToken(userToken);
    setUser(userData);
    setThemeDirectly(userData.theme);
  };

  const logout = () => {
    localStorage.removeItem("swiftserve_token");
    localStorage.removeItem("swiftserve_user");
    setToken(null);
    setUser(null);
  };

  const updateUserSettings = async (settings: { name?: string; theme?: "light" | "dark"; notifications?: boolean }) => {
    const res = await api.put("/auth/settings", settings);
    setUser((prev) => (prev ? { ...prev, ...res.data } : null));
    if (settings.theme) {
      setThemeDirectly(settings.theme);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        updateUserSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
