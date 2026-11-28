// The browser talks only to the Next.js origin. The route handler keeps the
// backend address server-side, avoiding CORS and stale public env variables.
const API_BASE = "/api";

export async function loginUser(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Authentication failed");
  }
  return res.json();
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
  if (!res.ok) throw new Error("Health check failed");
  return res.json();
}

export async function fetchDashboardSummary() {
  const res = await fetch(`${API_BASE}/dashboard/summary`, { cache: "no-store" });
  if (!res.ok) throw new Error("Dashboard summary failed");
  return res.json();
}

export async function fetchCustomers(search?: string) {
  const url = search ? `${API_BASE}/customers?search=${encodeURIComponent(search)}` : `${API_BASE}/customers`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch customers");
  return res.json();
}

export async function createCustomer(data: { name: string; phone?: string; email?: string; address?: string }) {
  const res = await fetch(`${API_BASE}/customers`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to create customer");
  return res.json();
}

export async function fetchProducts(search?: string) {
  const url = search ? `${API_BASE}/products?search=${encodeURIComponent(search)}` : `${API_BASE}/products`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

export async function createProduct(data: { name: string; description?: string; unit_price: number; stock_quantity: number }) {
  const res = await fetch(`${API_BASE}/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error("Failed to create product");
  return res.json();
}

export async function fetchOrders(status?: string) {
  const url = status ? `${API_BASE}/orders?status=${encodeURIComponent(status)}` : `${API_BASE}/orders`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch orders");
  return res.json();
}

export async function fetchPayments() {
  const res = await fetch(`${API_BASE}/payments`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch payments");
  return res.json();
}

export async function fetchDeliveries() {
  const res = await fetch(`${API_BASE}/deliveries`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch deliveries");
  return res.json();
}

export async function fetchSchema() {
  const res = await fetch(`${API_BASE}/database/schema`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch database schema");
  return res.json();
}

export async function linkDatabase(database_url: string, initialize_olivine_schema: boolean) {
  const res = await fetch(`${API_BASE}/database/connection`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ database_url, initialize_olivine_schema }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.detail || "Unable to link database");
  return body;
}

export async function unlinkDatabase() {
  const res = await fetch(`${API_BASE}/database/connection`, { method: "DELETE" });
  if (!res.ok) throw new Error("Unable to unlink database");
  return res.json();
}

export async function fetchHistory() {
  const res = await fetch(`${API_BASE}/agent/history`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch history");
  return res.json();
}

export async function sendAgentMessage(message: string, conversation_id?: string) {
  const res = await fetch(`${API_BASE}/agent/message`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversation_id })
  });
  if (!res.ok) throw new Error("Failed to send message to agent");
  return res.json();
}

export async function executeAgentPlan(plan_id: string, approved: boolean) {
  const res = await fetch(`${API_BASE}/agent/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ plan_id, approved })
  });
  if (!res.ok) throw new Error("Failed to execute agent plan");
  return res.json();
}
