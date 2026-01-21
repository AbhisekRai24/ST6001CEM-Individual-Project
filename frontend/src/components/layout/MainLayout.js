import React from "react";
import { motion, AnimatePresence } from "framer-motion";

const COLORS = {
    primary: "#6366f1", // Indigo
    navBackground: "#0f172a", // Slate 900
    surface: "#ffffff",
    background: "#f8fafc",
    border: "#e2e8f0",
    textPrimary: "#1e293b",
    textSecondary: "#64748b",
    activeText: "#ffffff", // Light text for dark background
};

const MainLayout = ({ children, activeTab, setActiveTab, memberCount }) => {
    const tabs = [
        { id: "overview", label: "Overview", icon: "📊" },
        { id: "members", label: "Members", icon: "👥", badge: memberCount },
        { id: "visualizations", label: "Heatmaps", icon: "🔥" },
        { id: "admin", label: "Settings", icon: "⚙️" },
    ];

    return (
        <div style={styles.container}>
            {/* 1. TOP NAV BAR */}
            <nav style={styles.topNav}>
                <div style={styles.brandGroup}>
                    <div style={styles.logoBox}>G</div>
                    <div>
                        <div style={styles.brandTitle}>RetainPro</div>
                        <div style={styles.brandSubtitle}>Predict & Retain Gym Members</div>
                    </div>
                </div>
                <div style={styles.navRight}>
                    <div style={styles.statusGroup}>
                        <span style={styles.pulseDot}></span>
                        <span style={styles.statusText}>System Active</span>
                    </div>
                    <div style={styles.avatar}>AD</div>
                </div>
            </nav>

            <div style={styles.layoutBody}>
                {/* 2. SIDEBAR */}
                <aside style={styles.sidebar}>
                    <div style={styles.menuLabel}>Main Menu</div>
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                style={{
                                    ...styles.sideTab,
                                    // Only apply active styles if this specific ID matches
                                    backgroundColor: isActive ? COLORS.navBackground : "transparent",
                                    color: isActive ? COLORS.activeText : COLORS.textSecondary,
                                    fontWeight: isActive ? "600" : "500",
                                }}
                                className="nav-button"
                            >
                                <span style={styles.tabIcon}>{tab.icon}</span>
                                <span style={{ flex: 1 }}>{tab.label}</span>

                                {/* Visual Accent: Framer motion pill */}
                                {isActive && (
                                    <motion.div
                                        layoutId="sidebarActive"
                                        style={styles.activePill}
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        transition={{ duration: 0.2 }}
                                    />
                                )}

                                {tab.badge > 0 && (
                                    <span style={{
                                        ...styles.badge,
                                        backgroundColor: isActive ? "rgba(255,255,255,0.2)" : COLORS.primary,
                                        color: "white"
                                    }}>
                                        {tab.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </aside>

                {/* 3. MAIN CONTENT AREA */}
                <main style={styles.mainArea}>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.2 }}
                            style={styles.contentWrapper}
                        >
                            {children}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>

            <style>{`
        .nav-button:hover {
          background-color: ${activeTab ? 'none' : '#f1f5f9'} !important;
          color: ${COLORS.textPrimary} !important;
        }
        /* Prevents hover styling from overriding active state */
        .nav-button:hover {
          background-color: #f1f5f9;
        }
        .nav-button[style*="background-color: rgb(15, 23, 42)"]:hover {
          background-color: ${COLORS.navBackground} !important;
          color: white !important;
        }
      `}</style>
        </div>
    );
};

const styles = {
    container: { display: "flex", flexDirection: "column", height: "100vh", backgroundColor: COLORS.background },
    topNav: {
        height: "64px", backgroundColor: COLORS.navBackground, display: "flex",
        alignItems: "center", justifyContent: "space-between", padding: "0 28px", zIndex: 100,
    },
    brandGroup: { display: "flex", alignItems: "center", gap: "14px" },
    logoBox: { width: "32px", height: "32px", backgroundColor: COLORS.primary, borderRadius: "6px", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "800" },
    brandTitle: { fontSize: "18px", fontWeight: "700", color: "#f1f5f9", lineHeight: 1 },
    brandSubtitle: { fontSize: "10px", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "1px", marginTop: "4px" },
    navRight: { display: "flex", alignItems: "center", gap: "20px" },
    statusGroup: { display: "flex", alignItems: "center", gap: "8px" },
    pulseDot: { width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10b981", boxShadow: "0 0 8px #10b981" },
    statusText: { fontSize: "12px", color: "#94a3b8" },
    avatar: { width: "32px", height: "32px", borderRadius: "50%", backgroundColor: "rgba(255,255,255,0.1)", color: "white", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", border: "1px solid rgba(255,255,255,0.2)" },

    layoutBody: { display: "flex", flex: 1, overflow: "hidden" },
    sidebar: { width: "260px", backgroundColor: COLORS.surface, borderRight: `1px solid ${COLORS.border}`, padding: "32px 16px", display: "flex", flexDirection: "column", gap: "4px" },
    menuLabel: { fontSize: "11px", fontWeight: "700", color: COLORS.textSecondary, textTransform: "uppercase", letterSpacing: "1px", padding: "0 16px 12px" },
    sideTab: {
        position: "relative", display: "flex", alignItems: "center", padding: "12px 16px", borderRadius: "10px",
        border: "none", cursor: "pointer", textAlign: "left", fontSize: "14px", transition: "all 0.2s ease"
    },
    activePill: { position: "absolute", right: "8px", width: "4px", height: "4px", backgroundColor: "white", borderRadius: "50%" },
    tabIcon: { marginRight: "12px", fontSize: "18px" },
    badge: { fontSize: "10px", padding: "2px 8px", borderRadius: "12px", fontWeight: "700" },

    mainArea: { flex: 1, overflowY: "auto", padding: "40px" },
    contentWrapper: { maxWidth: "1400px", margin: "0 auto" }
};

export default MainLayout;