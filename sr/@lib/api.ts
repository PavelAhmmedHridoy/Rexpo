const API_BASE_URL = process.env.NODE_ENV === "production" 
  ? "https://api.example.com"
  : "http://localhost:3001";

interface FetchOptions extends RequestInit {
  params?: Record<string, string | number>;
}

async function buildUrl(path: string, params?: Record<string, string | number>): Promise<string> {
  const url = new URL(path, API_BASE_URL);
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  
  return url.toString();
}

async function request<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const url = await buildUrl(path, options.params);
  
  const config: RequestInit = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  const response = await fetch(url, config);
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }
  
  return response.json();
}

// API methods
export const api = {
  get: <T>(path: string, params?: Record<string, string | number>) => 
    request<T>(path, { method: "GET", params }),
  
  post: <T>(path: string, data?: unknown) => 
    request<T>(path, { method: "POST", body: JSON.stringify(data) }),
  
  put: <T>(path: string, data?: unknown) => 
    request<T>(path, { method: "PUT", body: JSON.stringify(data) }),
  
  delete: <T>(path: string) => 
    request<T>(path, { method: "DELETE" }),
};

export default api;
