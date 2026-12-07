export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api").replace(/\/+$/, "");

export type User = { id: number; name: string; email: string; role: "owner" | "cashier" };
export type Category = { id: number; name: string; typeId?: number; type?: string; transactionType?: { id?: number; name: string } };
export type Transaction = {
  id: number; user_id: number; category_id: number; amount: string; description?: string | null;
  transaction_date?: string | null; created_at?: string | null; receipt_image?: string | null;
  user_name?: string; category_name?: string; category_type?: "income" | "expense";
};

export function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("kaskita_token") || "";
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (getToken()) headers.set("Authorization", `Bearer ${getToken()}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_URL}/${path.replace(/^\/+/, "")}`, { ...init, headers, cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new Error(body.message || `Permintaan gagal (${response.status})`);
  return body as T;
}

export function money(value: number | string) {
  return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(value) || 0);
}
export function unwrap<T>(response: { data: T }): T { return response.data; }
