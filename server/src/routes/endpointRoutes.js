const { validateEndpointURL } = require("../services/urlValidator");
const express = require("express");
const Endpoint = require("../models/Endpoint");

const router = express.Router();

// Get all endpoints
router.get("/", async (req, res) => {
  try {
    const endpoints = await Endpoint.find().sort({ createdAt: -1 });
    res.json(endpoints);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Add a new endpoint
// Add a new endpoint securely
router.post("/", async (req, res) => {
  try {
    const { name, url, method, interval, timeout } = req.body;

    if (!name?.trim() || !url?.trim()) {
      return res.status(400).json({
        message: "Endpoint name and URL are required",
      });
    }

    const allowedMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];

    if (method && !allowedMethods.includes(method)) {
      return res.status(400).json({
        message: "Invalid HTTP method",
      });
    }

    const validation = await validateEndpointURL(url);

    if (!validation.valid) {
      return res.status(400).json({
        message: validation.message,
      });
    }

    const endpoint = await Endpoint.create({
      name: name.trim(),
      url: validation.url,
      method: method || "GET",
      interval: interval || 60,
      timeout: timeout || 10000,
    });

    res.status(201).json(endpoint);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Delete an endpoint
router.delete("/:id", async (req, res) => {
  try {
    const endpoint = await Endpoint.findByIdAndDelete(req.params.id);

    if (!endpoint) {
      return res.status(404).json({ message: "Endpoint not found" });
    }

    res.json({ message: "Endpoint deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
