import { createContext, useContext, useState, useEffect } from "react";
import { LANGUAGES } from "../locales/translations";

const AppSettingsContext = createContext();

export const AppSettingsProvider = ({ children }) => {
  // Language state
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("app_language") || "id";
  });

  // Theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("app_theme") || "light";
  });

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("app_theme", theme);
  }, [theme]);

  // Save language preference & sync html lang attribute
  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem("app_language", language);

    // Opsional: Jika ingin mendukung RTL untuk Bahasa Arab di masa depan
    // document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const changeLanguage = (langCode) => {
    setLanguage(langCode);
  };

  const changeTheme = (newTheme) => {
    setTheme(newTheme);
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  };

  const currentLanguage =
    LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  return (
    <AppSettingsContext.Provider
      value={{
        language,
        setLanguage: changeLanguage,
        currentLanguage,
        languages: LANGUAGES,
        theme,
        setTheme: changeTheme,
        toggleTheme,
      }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
};

export const useAppSettings = () => {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error("useAppSettings must be used within AppSettingsProvider");
  }
  return context;
};
