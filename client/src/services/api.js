const API_BASE_URL = "http://localhost:5000/api";

const request = async (endpoint, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
};

export const getEndpoints = () => request("/endpoints");

export const getIncidents = () => request("/incidents");

export const getActiveIncidents = () => request("/incidents/active");

export const addEndpoint = (endpoint) =>
  request("/endpoints", {
    method: "POST",
    body: JSON.stringify(endpoint),
  });

export const deleteEndpoint = (id) =>
  request(`/endpoints/${id}`, {
    method: "DELETE",
  });

export const checkEndpoint = (id) =>
  request(`/monitor/${id}/check`, {
    method: "POST",
  });

export const getEndpointChecks = (id) => request(`/monitor/${id}/checks`);
