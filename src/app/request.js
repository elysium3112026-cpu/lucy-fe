// fetch for JSON APIs. Failures throw an ApiError whose message can be shown to the user;
// status is 0 when the server could not be reached.
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request(url, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  } catch {
    throw new ApiError(0, "Could not reach the server. Check your connection and try again.");
  }
  if (!response.ok) {
    if (response.status === 429) throw new ApiError(429, "Too many requests. Wait a little and try again.");
    const detail = await response.json().then((error) => error.detail, () => null);
    throw new ApiError(response.status, typeof detail === "string" ? detail : "Something went wrong. Try again.");
  }
  return response.status === 204 ? null : response.json();
}
