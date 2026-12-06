import { createContext, useContext, useState, useEffect } from "react";
import { toast } from "react-toastify";
import api from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let token = localStorage.getItem("admin_token");
    let userData = localStorage.getItem("admin_user");
    if (!token) {
      token = sessionStorage.getItem("admin_token");
      userData = sessionStorage.getItem("admin_user");
    }
    if (token && userData) {
      setUser(JSON.parse(userData));
    }
    setLoading(false);
  }, []);

  const login = async (username, password, rememberMe = false) => {
    try {
      const response = await api.post("/api/auth/login", {
        username,
        password,
        remember_me: rememberMe,
      });

      const { access_token, user: userData } = response.data;

      if (rememberMe) {
        localStorage.setItem("admin_token", access_token);
        localStorage.setItem("admin_user", JSON.stringify(userData));
      } else {
        sessionStorage.setItem("admin_token", access_token);
        sessionStorage.setItem("admin_user", JSON.stringify(userData));
      }

      setUser(userData);
      toast.success(
        `Selamat datang, ${userData.full_name || userData.username}!`,
      );
      return { success: true };
    } catch (error) {
      const errorMessage =
        error.response?.data?.detail ||
        "Login gagal. Cek koneksi atau kredensial.";
      toast.error(errorMessage);
      return { success: false, message: errorMessage };
    }
  };

  const logout = () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    sessionStorage.removeItem("admin_token");
    sessionStorage.removeItem("admin_user");
    setUser(null);
    toast.info("Anda telah logout.");
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
