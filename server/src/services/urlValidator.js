const net = require("net");
const dns = require("dns").promises;

const isPrivateIPv4 = (ip) => {
  const parts = ip.split(".").map(Number);

  if (parts.length !== 4 || parts.some((part) => part < 0 || part > 255)) {
    return true;
  }

  const [a, b] = parts;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    a >= 224
  );
};

const isPrivateIPv6 = (ip) => {
  const address = ip.toLowerCase().split("%")[0];

  return (
    address === "::" ||
    address === "::1" ||
    address.startsWith("fc") ||
    address.startsWith("fd") ||
    /^fe[89ab]/.test(address) ||
    address.startsWith("::ffff:") ||
    address.startsWith("2001:db8:")
  );
};

const isPrivateIP = (ip) => {
  const version = net.isIP(ip);

  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);

  return true;
};

const validateEndpointURL = async (value) => {
  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
      return { valid: false, message: "Only HTTP and HTTPS URLs are allowed" };
    }

    if (url.username || url.password) {
      return { valid: false, message: "URLs with credentials are not allowed" };
    }

    // Allow only our controlled local test API during development
    if (
      process.env.NODE_ENV !== "production" &&
      url.protocol === "http:" &&
      url.hostname === "localhost" &&
      url.port === "5000" &&
      (url.pathname === "/test-api/health" ||
        url.pathname === "/test-api/slow-health")
    ) {
      return { valid: true, url: url.toString() };
    }

    if (url.port && !["80", "443"].includes(url.port)) {
      return { valid: false, message: "Only ports 80 and 443 are allowed" };
    }

    const hostname = url.hostname.toLowerCase();

    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local")
    ) {
      return { valid: false, message: "Local addresses are not allowed" };
    }

    if (net.isIP(hostname)) {
      if (isPrivateIP(hostname)) {
        return {
          valid: false,
          message: "Private IP addresses are not allowed",
        };
      }

      return { valid: true, url: url.toString() };
    }

    const addresses = await dns.lookup(hostname, { all: true });

    if (
      !addresses.length ||
      addresses.some(({ address }) => isPrivateIP(address))
    ) {
      return {
        valid: false,
        message: "URL resolves to a restricted IP address",
      };
    }

    return { valid: true, url: url.toString() };
  } catch {
    return { valid: false, message: "Invalid or unreachable URL" };
  }
};

module.exports = { validateEndpointURL };
