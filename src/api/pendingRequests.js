const API_URL = import.meta.env.VITE_API_BASE_URL;

function authHeaders() {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

export async function fetchPendingRequests() {
  const res = await fetch(`${API_URL}/pending-requests`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Failed to fetch pending requests");
  const data = await res.json();
  return data.pending_requests || data;
}

export async function respondToRequest(requestId, status) {
  const res = await fetch(`${API_URL}/pending-requests/${requestId}`, {
    method: "PATCH",
    headers: authHeaders(),
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update request");
  return await res.json();
}

export async function fetchUserById(id) {
  const res = await fetch(`${API_URL}/users/${id}`, { headers: authHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  // backend may return { user: { ... } } or the user object directly
  if (!data) return null
  if (data.user) return data.user
  return data
}

export async function fetchCompanyById(id) {
  const res = await fetch(`${API_URL}/companies/${id}`, { headers: authHeaders() });
  if (!res.ok) return null;
  const data = await res.json();
  // backend may return { company: { ... } } or the company object directly
  if (!data) return null
  if (data.company) return data.company
  return data
}
