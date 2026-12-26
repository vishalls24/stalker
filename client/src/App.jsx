import { useEffect, useState } from "react";
import {
  Activity,
  LayoutDashboard,
  Globe,
  AlertTriangle,
  Gauge,
  FileBarChart,
  Settings,
  Plus,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  XCircle,
  Menu,
  Trash2,
} from "lucide-react";

import {
  getEndpoints,
  getIncidents,
  addEndpoint,
  getEndpointChecks,
  checkEndpoint,
  deleteEndpoint,
} from "./services/api";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import "./App.css";

function App() {
  const [endpoints, setEndpoints] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyEndpointId, setBusyEndpointId] = useState(null);
  const [endpointToDelete, setEndpointToDelete] = useState(null);

  const [newEndpoint, setNewEndpoint] = useState({
    name: "",
    url: "",
    method: "GET",
    interval: 60,
    timeout: 10000,
  });
  const [checkHistory, setCheckHistory] = useState({});

  const handleAddEndpoint = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      await addEndpoint({
        ...newEndpoint,
        interval: Number(newEndpoint.interval),
        timeout: Number(newEndpoint.timeout),
      });

      setNewEndpoint({
        name: "",
        url: "",
        method: "GET",
        interval: 60,
        timeout: 10000,
      });

      setShowAddModal(false);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleManualCheck = async (id) => {
    try {
      setBusyEndpointId(id);
      setError("");

      await checkEndpoint(id);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyEndpointId(null);
    }
  };

  const handleDeleteEndpoint = async () => {
    if (!endpointToDelete) return;

    const { _id } = endpointToDelete;

    try {
      setBusyEndpointId(_id);
      setError("");

      await deleteEndpoint(_id);
      setEndpointToDelete(null);

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyEndpointId(null);
    }
  };

  const loadDashboard = async () => {
    try {
      setError("");

      const [endpointData, incidentData] = await Promise.all([
        getEndpoints(),
        getIncidents(),
      ]);

      const historyResults = await Promise.all(
        endpointData.map(async (endpoint) => {
          try {
            const checks = await getEndpointChecks(endpoint._id);

            return [endpoint._id, checks];
          } catch {
            return [endpoint._id, []];
          }
        }),
      );

      setEndpoints(endpointData);
      setIncidents(incidentData);
      setCheckHistory(Object.fromEntries(historyResults));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();

    const interval = setInterval(loadDashboard, 10000);

    return () => clearInterval(interval);
  }, []);

  const healthy = endpoints.filter((e) => e.status === "UP").length;
  const down = endpoints.filter((e) => e.status === "DOWN").length;
  const degraded = endpoints.filter((e) => e.status === "DEGRADED").length;
  const activeIncidents = incidents.filter((i) => i.status === "OPEN").length;

  // Collect actual response times from monitoring history
  const allResponseTimes = Object.values(checkHistory)
    .flat()
    .map((check) => check.responseTime)
    .filter((time) => Number.isFinite(time) && time > 0);

  // Average response time
  const averageResponseTime =
    allResponseTimes.length > 0
      ? Math.round(
          allResponseTimes.reduce((sum, time) => sum + time, 0) /
            allResponseTimes.length,
        )
      : 0;

  // P95 response time (nearest-rank method)
  const sortedTimes = [...allResponseTimes].sort((a, b) => a - b);

  const p95ResponseTime =
    sortedTimes.length > 0
      ? sortedTimes[Math.ceil(sortedTimes.length * 0.95) - 1]
      : 0;

  const stats = [
    {
      label: "Monitored endpoints",
      value: endpoints.length,
      icon: Globe,
      color: "blue",
    },
    {
      label: "Healthy endpoints",
      value: healthy,
      icon: CheckCircle2,
      color: "green",
    },
    {
      label: "Degraded endpoints",
      value: degraded,
      icon: AlertTriangle,
      color: "orange",
    },
    {
      label: "Down endpoints",
      value: down,
      icon: XCircle,
      color: "red",
    },
    {
      label: "Active incidents",
      value: activeIncidents,
      icon: AlertTriangle,
      color: "orange",
    },
  ];

  const chartData = endpoints.flatMap((endpoint) => {
    const checks = checkHistory[endpoint._id] || [];

    return [...checks]
      .filter((check) => Number.isFinite(check.responseTime))
      .reverse()
      .map((check) => ({
        time: new Date(check.checkedAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        responseTime: check.responseTime,
        endpoint: endpoint.name,
      }));
  });

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Activity size={22} />
          </div>
          <span>
            STALKER<span className="brand-dot">.</span>
          </span>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">S</div>
          <div>
            <strong>My Workspace</strong>
            <small>Free Plan</small>
          </div>
        </div>

        <p className="nav-label">MONITORING</p>

        <nav className="navigation">
          <a className="nav-item active" href="#overview">
            <LayoutDashboard size={18} />
            Overview
          </a>
          <a className="nav-item" href="#endpoints">
            <Globe size={18} />
            Endpoints
          </a>
          <a className="nav-item" href="#incidents">
            <AlertTriangle size={18} />
            Incidents
          </a>
          <a className="nav-item" href="#performance">
            <Gauge size={18} />
            Performance
          </a>
          <a className="nav-item" href="#reports">
            <FileBarChart size={18} />
            Reports
          </a>
        </nav>

        <div className="sidebar-bottom">
          <a className="nav-item" href="#settings">
            <Settings size={18} />
            Settings
          </a>

          <div className="sidebar-footer">
            <div className="user-avatar">VS</div>
            <div>
              <strong>My Account</strong>
              <small>Personal workspace</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Workspace / Overview</div>
            <h1>Overview</h1>
          </div>

          <div className="top-actions">
            <button className="icon-button" onClick={loadDashboard}>
              <RefreshCw size={17} />
            </button>

            <button
              className="add-button"
              onClick={() => setShowAddModal(true)}
            >
              <Plus size={17} />
              Add endpoint
            </button>
          </div>
        </header>

        <section className="page-content" id="overview">
          <div className="welcome-row">
            <div>
              <h2>Good to see you.</h2>
              <p>Here's what's happening with your APIs.</p>
            </div>

            <div className="live-indicator">
              <span className="live-dot"></span>
              Live monitoring
            </div>
          </div>

          {error && <div className="error-banner">{error}</div>}

          {loading ? (
            <div className="loading-state">Loading dashboard...</div>
          ) : (
            <>
              <div className="stats-grid">
                {stats.map((stat) => {
                  const Icon = stat.icon;

                  return (
                    <div className="stat-card" key={stat.label}>
                      <div className="stat-top">
                        <span>{stat.label}</span>
                        <div className={`stat-icon ${stat.color}`}>
                          <Icon size={19} />
                        </div>
                      </div>

                      <div className="stat-value">{stat.value}</div>

                      <div className="stat-description">Current workspace</div>
                    </div>
                  );
                })}
              </div>

              <div className="section-heading" id="endpoints">
                <div>
                  <h2>Monitored endpoints</h2>
                  <p>Real-time health status of your APIs.</p>
                </div>

                <button className="text-button">
                  View all <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="table-card">
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>ENDPOINT</th>
                        <th>METHOD</th>
                        <th>STATUS</th>
                        <th>LAST CHECKED</th>
                        <th>INTERVAL</th>
                        <th>ACTIONS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {endpoints.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="empty-state">
                            No endpoints monitored yet.
                          </td>
                        </tr>
                      ) : (
                        endpoints.map((endpoint) => (
                          <tr key={endpoint._id}>
                            <td>
                              <div className="endpoint-name">
                                <div className="endpoint-icon">
                                  <Globe size={17} />
                                </div>
                                <div>
                                  <strong>{endpoint.name}</strong>
                                  <small>{endpoint.url}</small>
                                </div>
                              </div>
                            </td>

                            <td>
                              <span className="method-badge">
                                {endpoint.method}
                              </span>
                            </td>

                            <td>
                              <span
                                className={`status-badge ${endpoint.status.toLowerCase()}`}
                              >
                                <span className="status-dot"></span>
                                {endpoint.status}
                              </span>
                            </td>

                            <td>
                              {endpoint.lastCheckedAt
                                ? new Date(
                                    endpoint.lastCheckedAt,
                                  ).toLocaleString()
                                : "Not checked"}
                            </td>

                            <td>{endpoint.interval}s</td>

                            <td>
                              <div className="endpoint-actions">
                                <button
                                  className="action-button check-action"
                                  title="Check endpoint now"
                                  disabled={busyEndpointId === endpoint._id}
                                  onClick={() =>
                                    handleManualCheck(endpoint._id)
                                  }
                                >
                                  <RefreshCw
                                    size={15}
                                    className={
                                      busyEndpointId === endpoint._id
                                        ? "spinning"
                                        : ""
                                    }
                                  />
                                  {busyEndpointId === endpoint._id
                                    ? "Checking..."
                                    : "Check"}
                                </button>

                                <button
                                  className="action-button delete-action"
                                  title="Delete endpoint"
                                  disabled={busyEndpointId === endpoint._id}
                                  onClick={() => setEndpointToDelete(endpoint)}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="chart-card">
                <div className="panel-heading">
                  <div>
                    <h2>Response time history</h2>
                    <p>How your APIs are performing over time.</p>
                  </div>
                  <Activity size={19} />
                </div>

                {chartData.length === 0 ? (
                  <div className="empty-panel">
                    <span>No response-time data available yet.</span>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={chartData}>
                      <CartesianGrid stroke="#252a35" strokeDasharray="3 3" />

                      <XAxis
                        dataKey="time"
                        stroke="#7e8797"
                        tick={{ fontSize: 10 }}
                      />

                      <YAxis
                        stroke="#7e8797"
                        tick={{ fontSize: 10 }}
                        unit=" ms"
                      />

                      <Tooltip
                        contentStyle={{
                          background: "#151922",
                          border: "1px solid #303744",
                          borderRadius: "8px",
                          color: "#e8eaf0",
                        }}
                        formatter={(value) => [`${value} ms`, "Response time"]}
                        labelFormatter={(label) => `Checked at ${label}`}
                      />

                      <Line
                        type="monotone"
                        dataKey="responseTime"
                        stroke="#39c993"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="bottom-grid">
                <div className="panel-card" id="incidents">
                  <div className="panel-heading">
                    <div>
                      <h2>Recent incidents</h2>
                      <p>Latest detected API issues.</p>
                    </div>
                    <AlertTriangle size={19} />
                  </div>

                  {incidents.length === 0 ? (
                    <div className="empty-panel">
                      <CheckCircle2 size={25} />
                      <strong>All clear for now</strong>
                      <span>No incidents recorded.</span>
                    </div>
                  ) : (
                    incidents.slice(0, 5).map((incident) => (
                      <div className="incident-item" key={incident._id}>
                        <div>
                          <strong>
                            {incident.endpoint?.name || "Unknown endpoint"}
                          </strong>
                          <small>
                            {new Date(incident.startedAt).toLocaleString()}
                          </small>
                        </div>
                        <span
                          className={`status-badge ${
                            incident.status === "OPEN" ? "down" : "up"
                          }`}
                        >
                          {incident.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="panel-card" id="performance">
                  <div className="panel-heading">
                    <div>
                      <h2>Monitoring activity</h2>
                      <p>Current monitoring overview.</p>
                    </div>
                    <Activity size={19} />
                  </div>

                  <div className="performance-metrics">
                    <div className="performance-metric">
                      <span>Average response time</span>
                      <strong>
                        {allResponseTimes.length > 0
                          ? `${averageResponseTime} ms`
                          : "No data"}
                      </strong>
                    </div>

                    <div className="performance-metric">
                      <span>P95 response time</span>
                      <strong>
                        {allResponseTimes.length > 0
                          ? `${p95ResponseTime} ms`
                          : "No data"}
                      </strong>
                    </div>

                    <div className="performance-metric">
                      <span>Recorded checks</span>
                      <strong>{allResponseTimes.length}</strong>
                    </div>
                  </div>

                  <div className="activity-summary">
                    <div className="activity-icon">
                      <Clock size={20} />
                    </div>
                    <div>
                      <strong>Automatic checks enabled</strong>
                      <span>Scheduler checks endpoints every 10 seconds.</span>
                    </div>
                  </div>

                  <div className="activity-summary">
                    <div className="activity-icon">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <strong>{healthy} healthy endpoints</strong>
                      <span>Based on the latest recorded status.</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        {showAddModal && (
          <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <h2>Add endpoint</h2>
                  <p>Start monitoring a new API endpoint.</p>
                </div>

                <button
                  className="modal-close"
                  onClick={() => setShowAddModal(false)}
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleAddEndpoint}>
                <label>Endpoint name</label>
                <input
                  required
                  placeholder="My API"
                  value={newEndpoint.name}
                  onChange={(e) =>
                    setNewEndpoint({
                      ...newEndpoint,
                      name: e.target.value,
                    })
                  }
                />

                <label>API URL</label>
                <input
                  required
                  type="url"
                  placeholder="https://api.example.com/health"
                  value={newEndpoint.url}
                  onChange={(e) =>
                    setNewEndpoint({
                      ...newEndpoint,
                      url: e.target.value,
                    })
                  }
                />

                <div className="form-grid">
                  <div>
                    <label>HTTP method</label>
                    <select
                      value={newEndpoint.method}
                      onChange={(e) =>
                        setNewEndpoint({
                          ...newEndpoint,
                          method: e.target.value,
                        })
                      }
                    >
                      {["GET", "POST", "PUT", "PATCH", "DELETE"].map(
                        (method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  <div>
                    <label>Interval (seconds)</label>
                    <input
                      type="number"
                      min="10"
                      max="3600"
                      required
                      value={newEndpoint.interval}
                      onChange={(e) =>
                        setNewEndpoint({
                          ...newEndpoint,
                          interval: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <label>Timeout (milliseconds)</label>
                <input
                  type="number"
                  min="1000"
                  max="30000"
                  required
                  value={newEndpoint.timeout}
                  onChange={(e) =>
                    setNewEndpoint({
                      ...newEndpoint,
                      timeout: e.target.value,
                    })
                  }
                />

                <div className="modal-actions">
                  <button
                    type="button"
                    className="cancel-button"
                    onClick={() => setShowAddModal(false)}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="add-button"
                    disabled={saving}
                  >
                    {saving ? "Adding..." : "Add endpoint"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {endpointToDelete && (
          <div
            className="modal-overlay"
            onClick={() => setEndpointToDelete(null)}
          >
            <div
              className="modal-card delete-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="delete-modal-icon">
                <Trash2 size={24} />
              </div>

              <div className="modal-header">
                <div>
                  <h2>Delete endpoint?</h2>
                  <p>
                    Are you sure you want to delete{" "}
                    <strong>{endpointToDelete.name}</strong>?
                  </p>
                </div>
              </div>

              <p className="delete-warning">This action cannot be undone.</p>

              <div className="modal-actions">
                <button
                  className="cancel-button"
                  disabled={busyEndpointId === endpointToDelete._id}
                  onClick={() => setEndpointToDelete(null)}
                >
                  Cancel
                </button>

                <button
                  className="delete-confirm-button"
                  disabled={busyEndpointId === endpointToDelete._id}
                  onClick={handleDeleteEndpoint}
                >
                  {busyEndpointId === endpointToDelete._id
                    ? "Deleting..."
                    : "Yes, delete"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
