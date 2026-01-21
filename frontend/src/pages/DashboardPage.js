import React, { useCallback, useEffect, useState } from "react";
import { getInsights, getPredictions } from "../services/api.js";

// Components
import MainLayout from "../components/layout/MainLayout.js";
import OverviewTab from "../components/OverviewTab.js";
import MembersTab from "../components/MembersTab.js";
import AdminTab from "../components/AdminTab.js";
import AttendanceHeatmapTab from "../components/AttendanceHeatmapTab.js";

function DashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [insights, setInsights] = useState({});
  const [modal, setModal] = useState({ open: false, message: "" });

  // --- Data Loading Logic ---
  const loadInsights = useCallback(async () => {
    try {
      const response = await getInsights();
      setInsights(response);
    } catch (err) { console.error("Insights Error:", err); }
  }, []);

  const loadPredictions = useCallback(async () => {
    try {
      const response = await getPredictions();
      setPredictions(response);
    } catch (err) { console.error("Predictions Error:", err); }
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [p, i] = await Promise.all([getPredictions(), getInsights()]);
        setPredictions(p);
        setInsights(i);
        setError("");
      } catch (err) {
        setError(err?.response?.data?.error || "Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  // --- Event Handlers ---
  const handleUploadSuccess = (newPredictions, count) => {
    setPredictions((prev) => {
      const emails = new Set(newPredictions.map((item) => item.email));
      return [...newPredictions, ...prev.filter((item) => !emails.has(item.email))];
    });
    loadInsights();
    setModal({ open: true, message: `Processed ${count} member records successfully.` });
  };

  const handleDataChange = () => {
    loadPredictions();
    loadInsights();
  };

  const handleMemberDeleted = (email) => {
    setPredictions(p => p.filter(x => x.email !== email));
  };

  // --- Render Helpers ---
  if (loading) return (
    <div style={localStyles.loader}>
      <div className="spinner"></div>
      <p>Initializing System...</p>
      <style>{`
        .spinner {
          width: 30px; height: 30px; border: 3px solid #e2e8f0;
          border-top-color: #6366f1; border-radius: 50%;
          animation: spin 0.8s linear infinite; margin-bottom: 12px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );

  return (
    <MainLayout
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      memberCount={predictions.length}
    >
      {/* Error Banner */}
      {error && <div style={localStyles.errorBar}>{error}</div>}

      {/* Tab Switcher Logic */}
      {activeTab === "overview" && (
        <OverviewTab
          insights={insights}
          onUploadSuccess={handleUploadSuccess}
          predictions={predictions}
        />
      )}

      {activeTab === "members" && (
        <MembersTab
          predictions={predictions}
          onMemberDeleted={handleMemberDeleted}
        />
      )}

      {activeTab === "visualizations" && (
        <AttendanceHeatmapTab predictions={predictions} />
      )}

      {activeTab === "admin" && (
        <AdminTab
          predictions={predictions}
          onDataChange={handleDataChange}
        />
      )}

      {/* Success Modal (Scoped to Dashboard Actions) */}
      {modal.open && (
        <div style={localStyles.modalOverlay}>
          <div style={localStyles.modalCard}>
            <div style={localStyles.modalIcon}>✓</div>
            <h3 style={{ margin: "12px 0 8px" }}>Update Complete</h3>
            <p style={{ color: "#64748b", marginBottom: "24px", fontSize: "14px" }}>{modal.message}</p>
            <button
              onClick={() => setModal({ open: false, message: "" })}
              style={localStyles.primaryBtn}
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}
    </MainLayout>
  );
}

// Scoped styles for Dashboard-specific elements (Modals/Loaders)
const localStyles = {
  loader: {
    height: "100vh", display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", color: "#64748b"
  },
  errorBar: {
    backgroundColor: "#fee2e2", color: "#b91c1c", padding: "14px 20px",
    borderRadius: "10px", marginBottom: "24px", border: "1px solid #fecaca", fontSize: "14px"
  },
  modalOverlay: {
    position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.7)",
    backdropFilter: "blur(4px)", display: "flex", alignItems: "center",
    justifyContent: "center", zIndex: 1000
  },
  modalCard: {
    backgroundColor: "white", padding: "32px", borderRadius: "20px",
    width: "360px", textAlign: "center", boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)"
  },
  modalIcon: {
    width: "48px", height: "48px", backgroundColor: "#f0fdf4", color: "#16a34a",
    borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
    margin: "0 auto", fontSize: "24px"
  },
  primaryBtn: {
    backgroundColor: "#6366f1", color: "white", border: "none", padding: "12px 24px",
    borderRadius: "10px", cursor: "pointer", width: "100%", fontWeight: "600"
  },
};

export default DashboardPage;