import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosRequestHeaders,
} from "axios";
import { getErrorMessage } from "./api";

const apiClient: AxiosInstance = axios.create({
  baseURL: "/",
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      const headers = config.headers as Record<string, string> | undefined;
      config.headers = {
        ...headers,
        Authorization: `Bearer ${token}`,
      } as unknown as AxiosRequestHeaders;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const errorData = error.response?.data as Record<string, any> | undefined;
    const message = errorData?.error || error.message || "API request failed";
    return Promise.reject(new Error(getErrorMessage(message)));
  },
);

export function apiRequest<T = any>(config: AxiosRequestConfig) {
  return apiClient.request<T>(config).then((response) => response.data);
}

export default apiClient;
