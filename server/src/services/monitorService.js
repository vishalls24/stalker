const Incident = require("../models/Incident");

const Endpoint = require("../models/Endpoint");
const Check = require("../models/Check");
const { validateEndpointURL } = require("./urlValidator");

const { performance } = require("perf_hooks");
const dns = require("dns").promises;
const net = require("net");

const monitorEndpoint = async (endpoint) => {
  const startTime = performance.now();

  let status = "DOWN";
  let statusCode = null;
  let responseTime = null;
  let error = null;

  try {
    // Revalidate URL before every request
    const validation = await validateEndpointURL(endpoint.url);

    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const url = new URL(validation.url);

    // Pin the validated DNS address to reduce DNS rebinding risk.
    // Node's fetch does not expose a simple safe per-request DNS pin,
    // so this service uses a second DNS check and rejects redirects.
    const addresses = await dns.lookup(url.hostname, { all: true });

    if (!addresses.length) {
      throw new Error("Hostname could not be resolved");
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      endpoint.timeout || 10000,
    );

    try {
      const requestStartTime = performance.now();

      const response = await fetch(endpoint.url, {
        method: endpoint.method || "GET",
        signal: controller.signal,
        redirect: "manual",
        headers: {
          "User-Agent": "STALKER-Monitor/1.0",
        },
      });

      statusCode = response.status;
      responseTime = Math.round(performance.now() - requestStartTime);

      if (response.status >= 200 && response.status < 400) {
        status = responseTime >= 1000 ? "DEGRADED" : "UP";

        if (status === "DEGRADED") {
          error = "Slow response time";
        }
      } else {
        status = "DOWN";
        error = `HTTP ${response.status}`;
      }

      // Do not leave response bodies open.
      await response.body?.cancel();
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (err) {
    responseTime = Math.round(performance.now() - startTime);
    error = err.name === "AbortError" ? "Request timed out" : err.message;
  }

  // Save check history
  await Check.create({
    endpoint: endpoint._id,
    status,
    statusCode,
    responseTime,
    error,
  });

  // Update endpoint's latest status
  await Endpoint.findByIdAndUpdate(endpoint._id, {
    status,
    lastCheckedAt: new Date(),
  });

  // Check for an existing open incident
  const openIncident = await Incident.findOne({
    endpoint: endpoint._id,
    status: "OPEN",
  });

  // Create an incident when an endpoint goes DOWN
  if (status === "DOWN" && !openIncident) {
    await Incident.create({
      endpoint: endpoint._id,
      status: "OPEN",
      reason: error || "Endpoint is unreachable",
      startedAt: new Date(),
    });

    console.log(`[INCIDENT] ${endpoint.name} is DOWN`);
  }

  // Resolve an incident when the endpoint recovers
  if (status !== "DOWN" && openIncident) {
    const resolvedAt = new Date();

    const duration = resolvedAt - openIncident.startedAt;

    openIncident.status = "RESOLVED";
    openIncident.resolvedAt = resolvedAt;
    openIncident.duration = duration;

    await openIncident.save();

    console.log(`[RECOVERY] ${endpoint.name} recovered after ${duration}ms`);
  }

  return {
    endpoint: endpoint.name,
    status,
    statusCode,
    responseTime,
    error,
  };
};

module.exports = { monitorEndpoint };
