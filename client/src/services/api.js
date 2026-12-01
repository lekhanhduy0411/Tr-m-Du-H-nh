const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

async function requestJson(endpoint, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = data?.error || `Yêu cầu thất bại (HTTP ${res.status})`;
      const error = new Error(message);
      error.status = res.status;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function fetchDestinations(timeoutMs = 6000) {
  return requestJson('/api/destinations', { method: 'GET' }, timeoutMs);
}

export function fetchDestinationBySlug(slug, timeoutMs = 6000) {
  return requestJson(`/api/destinations/${encodeURIComponent(slug)}`, { method: 'GET' }, timeoutMs);
}

export function verifyAdminPin(pin) {
  return requestJson(
    '/api/destinations/verify-pin',
    {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
    },
    10000
  );
}

export function createDestination(payload, pin) {
  return requestJson(
    '/api/destinations',
    {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
      body: JSON.stringify(payload),
    },
    12000
  );
}

export function updateDestination(id, payload, pin) {
  return requestJson(
    `/api/destinations/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      headers: { 'x-admin-pin': pin },
      body: JSON.stringify(payload),
    },
    12000
  );
}

export function deleteDestination(id, pin) {
  return requestJson(
    `/api/destinations/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    },
    10000
  );
}

export function importDestinations(items, pin, mode = 'upsert') {
  return requestJson(
    `/api/destinations/import?mode=${encodeURIComponent(mode)}`,
    {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
      body: JSON.stringify(items),
    },
    15000
  );
}
