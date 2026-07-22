import { api } from "./client";
import type { Customer, Product, Challan, Paginated, User } from "../types";

// --- Auth ---
export const loginApi = (email: string, password: string) =>
  api.post<{ success: boolean; data: { token: string; user: User } }>("/auth/login", { email, password });

// --- Customers ---
export const listCustomersApi = (params: Record<string, string | undefined>) =>
  api.get<Paginated<Customer>>("/customers", { params });
export const getCustomerApi = (id: string) => api.get<{ data: Customer }>(`/customers/${id}`);
export const createCustomerApi = (payload: Partial<Customer>) => api.post<{ data: Customer }>("/customers", payload);
export const updateCustomerApi = (id: string, payload: Partial<Customer>) =>
  api.patch<{ data: Customer }>(`/customers/${id}`, payload);
export const addFollowUpNoteApi = (id: string, note: string) =>
  api.post(`/customers/${id}/follow-up-notes`, { note });

// --- Products ---
export const listProductsApi = (params: Record<string, string | undefined>) =>
  api.get<Paginated<Product>>("/products", { params });
export const getProductApi = (id: string) => api.get<{ data: Product }>(`/products/${id}`);
export const createProductApi = (payload: Partial<Product> & { unitPrice: number }) =>
  api.post<{ data: Product }>("/products", payload);
export const updateProductApi = (id: string, payload: Partial<Product>) =>
  api.patch<{ data: Product }>(`/products/${id}`, payload);
export const recordStockMovementApi = (
  id: string,
  payload: { quantity: number; movementType: "IN" | "OUT"; reason: string }
) => api.post(`/products/${id}/stock-movements`, payload);

// --- Challans ---
export const listChallansApi = (params: Record<string, string | undefined>) =>
  api.get<Paginated<Challan>>("/challans", { params });
export const getChallanApi = (id: string) => api.get<{ data: Challan }>(`/challans/${id}`);
export const createChallanApi = (payload: {
  customerId: string;
  items: { productId: string; quantity: number }[];
  status?: "DRAFT" | "CONFIRMED";
}) => api.post<{ data: Challan }>("/challans", payload);
export const confirmChallanApi = (id: string) => api.post<{ data: Challan }>(`/challans/${id}/confirm`);
export const cancelChallanApi = (id: string) => api.post<{ data: Challan }>(`/challans/${id}/cancel`);
