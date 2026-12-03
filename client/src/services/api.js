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

export function fetchProvinces(timeoutMs = 6000) {
  return requestJson('/api/provinces', { method: 'GET' }, timeoutMs);
}

export function fetchProvinceBySlug(slug, timeoutMs = 6000) {
  return requestJson(`/api/provinces/${encodeURIComponent(slug)}`, { method: 'GET' }, timeoutMs);
}

export function fetchDestinations(timeoutMs = 6000, params = null) {
  let qs = '';
  if (params && typeof params === 'object') {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        sp.set(k, String(v));
      }
    });
    const str = sp.toString();
    if (str) qs = `?${str}`;
  }
  return requestJson(`/api/destinations${qs}`, { method: 'GET' }, timeoutMs);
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

export async function uploadDestinationImage(id, file, pin, imageSourceNote = '', timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const formData = new FormData();
    formData.append('image', file);
    if (imageSourceNote) {
      formData.append('imageSourceNote', imageSourceNote);
    }

    const res = await fetch(`${API_BASE_URL}/api/destinations/${encodeURIComponent(id)}/upload-image`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'x-admin-pin': pin,
      },
      body: formData,
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = data?.error || `Tải ảnh thất bại (HTTP ${res.status})`;
      const error = new Error(message);
      error.status = res.status;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function reviewDestinationImage(id, action, pin, imageSourceNote) {
  const payload = { action };
  if (imageSourceNote !== undefined) {
    payload.imageSourceNote = imageSourceNote;
  }
  return requestJson(
    `/api/destinations/${encodeURIComponent(id)}/image-review`,
    {
      method: 'PATCH',
      headers: { 'x-admin-pin': pin },
      body: JSON.stringify(payload),
    },
    12000
  );
}

export function setProvinceCover(provinceSlug, { destinationSlug, destinationId } = {}, pin) {
  return requestJson(
    `/api/provinces/${encodeURIComponent(provinceSlug)}/cover`,
    {
      method: 'PUT',
      headers: { 'x-admin-pin': pin },
      body: JSON.stringify({ destinationSlug, destinationId }),
    },
    12000
  );
}

export function generateProvinceCoverAI(provinceSlug, customPrompt, pin) {
  return requestJson(
    `/api/provinces/${encodeURIComponent(provinceSlug)}/generate-cover`,
    {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
      body: JSON.stringify({ customPrompt: customPrompt || '' }),
    },
    95000
  );
}
