const express = require("express");
const Incident = require("../models/Incident");

const router = express.Router();

// Get all incidents
router.get("/", async (req, res) => {
  try {
    const incidents = await Incident.find()
      .populate("endpoint", "name url")
      .sort({ startedAt: -1 });

    res.json(incidents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get open incidents
router.get("/active", async (req, res) => {
  try {
    const incidents = await Incident.find({ status: "OPEN" })
      .populate("endpoint", "name url")
      .sort({ startedAt: -1 });

    res.json(incidents);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
