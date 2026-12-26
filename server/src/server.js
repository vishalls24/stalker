const endpointRoutes = require("./routes/endpointRoutes");
const monitorRoutes = require("./routes/monitorRoutes");
const incidentRoutes = require("./routes/incidentRoutes");

const { startScheduler } = require("./services/scheduler");

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

require("dotenv").config();

const app = express();

// Middleware
app.use(express.json());

// CORS configuration
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error("Not allowed by CORS"));
    },
  }),
);

// STALKER: Testing routes (local development only)
if (process.env.ENABLE_TEST_ROUTES === "true") {
  let testApiIsDown = false;

  // Simulated slow API
  app.get("/test-api/slow-health", (req, res) => {
    if (testApiIsDown) {
      return res.status(503).json({
        status: "DOWN",
        message: "Simulated API outage",
      });
    }

    setTimeout(() => {
      res.status(200).json({
        status: "UP",
        message: "Simulated slow API response",
      });
    }, 1500);
  });

  // Controlled test API
  app.get("/test-api/health", (req, res) => {
    if (testApiIsDown) {
      return res.status(503).json({
        status: "DOWN",
        message: "Simulated API outage",
      });
    }

    res.status(200).json({
      status: "UP",
      message: "Test API is healthy",
    });
  });

  // Change simulated API status
  app.post("/test-api/status", (req, res) => {
    const { down } = req.body || {};

    if (typeof down !== "boolean") {
      return res.status(400).json({
        message: "Provide down as true or false",
      });
    }

    testApiIsDown = down;

    res.json({
      message: `Test API is now ${down ? "DOWN" : "UP"}`,
    });
  });
}

// API routes
app.use("/api/endpoints", endpointRoutes);
app.use("/api/monitor", monitorRoutes);
app.use("/api/incidents", incidentRoutes);

// Root health check
app.get("/", (req, res) => {
  res.json({
    message: "STALKER API is running 🚀",
  });
});

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected successfully!");

    app.listen(PORT, () => {
      console.log(`STALKER server running on port ${PORT}`);
      startScheduler();
    });
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    console.error(error);

    if (error.reason?.servers) {
      for (const [address, server] of error.reason.servers) {
        console.log("\nServer:", address);
        console.log("Type:", server.type);
        console.log("Error:", server.error?.message || "No specific error");
      }
    }

    process.exit(1);
  }
};

startServer();
