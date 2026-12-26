const express = require("express");
const mongoose = require("mongoose");

const Endpoint = require("../models/Endpoint");
const Check = require("../models/Check");
const { monitorEndpoint } = require("../services/monitorService");

const router = express.Router();

// Manually check an endpoint
router.post("/:id/check", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid endpoint ID",
      });
    }

    const endpoint = await Endpoint.findById(req.params.id);

    if (!endpoint) {
      return res.status(404).json({
        message: "Endpoint not found",
      });
    }

    const result = await monitorEndpoint(endpoint);

    res.json({
      message: "Health check completed",
      result,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Get endpoint check history
router.get("/:id/checks", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid endpoint ID",
      });
    }

    const checks = await Check.find({
      endpoint: req.params.id,
    })
      .sort({ checkedAt: -1 })
      .limit(100);

    res.json(checks);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
