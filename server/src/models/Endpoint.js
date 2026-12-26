const mongoose = require("mongoose");

const endpointSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    url: {
      type: String,
      required: true,
      trim: true,
    },

    method: {
      type: String,
      enum: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      default: "GET",
    },

    interval: {
      type: Number,
      default: 60,
    },

    timeout: {
      type: Number,
      default: 10000,
    },

    status: {
      type: String,
      enum: ["UP", "DOWN", "DEGRADED", "UNKNOWN"],
      default: "UNKNOWN",
    },

    lastCheckedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Endpoint", endpointSchema);
