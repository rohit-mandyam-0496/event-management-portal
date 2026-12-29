export const TOKEN_KEY = "eventPortal.token";

let onSessionLost = () => {};
export const setSessionLostHandler = (handler) => {
  onSessionLost = handler;
};

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || "Request failed");
    this.status = status;
    this.code = body?.code;
    /** { fieldName: message } */
    this.fields = Object.fromEntries(
      (body?.details ?? []).map((d) => [d.field, d.message]),
    );
  }
}

export async function api(
  path,
  { method = "GET", body, timezone, signal } = {},
) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (timezone) headers["X-Timezone"] = timezone;

  const isForm = body instanceof FormData;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      signal,
      body: isForm || !body ? body : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(0, {
      message: "Cannot reach the server. Is the API running?",
    });
  }

  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new ApiError(response.status, data);
    if (response.status === 401 && token) onSessionLost(token, error.message);
    throw error;
  }
  return data;
}
