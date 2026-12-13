export const API_URL = "http://localhost:5001";

// Sends a request to the server and returns the JSON reply.
// If the server answers with an error, this throws an Error with its message.
export async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (err) {
    throw new Error("Cannot reach the server. Is it running?");
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

// Shortcut for POST and PUT requests that send a JSON body
export function sendJson(path, method, body) {
  return request(path, { method, body: JSON.stringify(body) });
}