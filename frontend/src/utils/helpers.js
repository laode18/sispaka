const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

export const getFullImageUrl = (url) => {
  if (!url) {
    return "/placeholder-image.png";
  }

  // URL eksternal atau URL absolut
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  // Path relatif menjadi path absolut
  const normalizedPath = url.startsWith("/") ? url : `/uploads/${url}`;

  return `${API_BASE_URL}${normalizedPath}`;
};

export const formatIndonesianDate = (dateStr, options = {}) => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      ...options,
    });
  } catch {
    return "-";
  }
};

export const formatDuration = (minutes) => {
  if (!minutes || minutes < 0) return "-";
  if (minutes < 60) return `${minutes} mnt`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}j ${mins}m`;
};

export const truncate = (text, maxLength = 100) => {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
};
