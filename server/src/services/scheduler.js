const cron = require("node-cron");
const Endpoint = require("../models/Endpoint");
const { monitorEndpoint } = require("./monitorService");

const runningChecks = new Set();

const startScheduler = () => {
  console.log("STALKER. monitoring scheduler started");

  // Check endpoints every 10 seconds.
  cron.schedule("*/10 * * * * *", async () => {
    try {
      const endpoints = await Endpoint.find();

      for (const endpoint of endpoints) {
        const interval = Math.max(endpoint.interval || 60, 10);
        const lastChecked = endpoint.lastCheckedAt
          ? new Date(endpoint.lastCheckedAt).getTime()
          : 0;

        const isDue = Date.now() - lastChecked >= interval * 1000;

        if (!isDue || runningChecks.has(endpoint._id.toString())) {
          continue;
        }

        runningChecks.add(endpoint._id.toString());

        monitorEndpoint(endpoint)
          .then((result) => {
            console.log(
              `[MONITOR] ${result.endpoint}: ${result.status} (${result.responseTime}ms)`,
            );
          })
          .catch((error) => {
            console.error(`[MONITOR ERROR] ${endpoint.name}:`, error.message);
          })
          .finally(() => {
            runningChecks.delete(endpoint._id.toString());
          });
      }
    } catch (error) {
      console.error("Scheduler error:", error.message);
    }
  });
};

module.exports = { startScheduler };
