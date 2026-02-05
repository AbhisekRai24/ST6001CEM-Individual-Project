import React from 'react';
import { motion } from 'framer-motion';
import CSVUpload from '../components/CSVUpload.js';
import RiskBreakdownChart from '../components/RiskBreakdownChart.js';
import AgeDistributionChart from '../components/AgeDistributionChart.js';
import SocialConnectionChart from '../components/Socialconnectionchart.js';
import MembershipTypeChart from '../components/Membershiptypechart.js';

const COLORS = {
  indigo: "#6366f1",
  emerald: "#10b981",
  rose: "#f43f5e",
  amber: "#f59e0b",
  slate: "#64748b",
  dark: "#0f172a",
};

function OverviewTab({ insights, onUploadSuccess, predictions }) {
  const metrics = [
    {
      label: 'Total Members',
      value: insights.total_members ?? 0,
      icon: '👥',
      sub: 'Active gym accounts',
      color: COLORS.indigo,
    },
    {
      label: 'High Risk',
      value: insights.high_risk_count ?? 0,
      icon: '🔴',
      sub: 'Needs immediate attention',
      color: COLORS.rose,
    },
    {
      label: 'Avg. Retention',
      value: `${Math.round((insights.average_retention_probability ?? 0) * 100)}%`,
      icon: '🎯',
      sub: 'System-wide probability',
      color: COLORS.emerald,
    },
    {
      label: 'Weekly Visits',
      value: (insights.average_attendance ?? 0).toFixed(1),
      icon: '⚡',
      sub: 'Avg. sessions per week',
      color: COLORS.amber,
    },
  ];

  // Animation variants for staggered load
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" style={styles.pageContainer}>

      {/* 1. Dashboard Header */}
      <div style={styles.headerSection}>
        <div>
          <h2 style={styles.title}>Intelligence Overview</h2>
          <p style={styles.subtitle}>Real-time retention analytics and dropout risk monitoring.</p>
        </div>

      </div>

      {/* 2. Primary Metrics Row */}
      <div style={styles.metricsGrid}>
        {metrics.map((m, idx) => (
          <motion.div key={idx} variants={item} style={styles.metricCard}>
            <div style={styles.metricHeader}>
              <span style={{ ...styles.iconWrapper, color: m.color, backgroundColor: `${m.color}15` }}>
                {m.icon}
              </span>
            </div>
            <div style={styles.metricValue}>{m.value}</div>
            <div style={styles.metricLabel}>{m.label}</div>
            <div style={styles.metricSub}>{m.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* 3. Actions & High-Level Breakdown */}
      <div style={styles.middleGrid}>
        <motion.div variants={item} style={styles.actionCard}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Data Intake</h3>
            <span style={styles.tag}>CSV Upload</span>
          </div>
          <p style={styles.cardDesc}>Upload member attendance logs.</p>
          <CSVUpload onSuccess={onUploadSuccess} />
        </motion.div>

        <motion.div variants={item} style={styles.summaryCard}>
          <h3 style={styles.cardTitle}>Retention Health</h3>
          <div style={styles.progressContainer}>
            <div style={styles.progressHeader}>
              <span>Risk Severity Mix</span>
              <span>{insights.total_members ?? 0} total</span>
            </div>
            <div style={styles.multiBar}>
              <div style={{ ...styles.barSegment, width: `${(insights.low_risk_count / insights.total_members) * 100}%`, backgroundColor: COLORS.emerald }} title="Low Risk"></div>
              <div style={{ ...styles.barSegment, width: `${(insights.medium_risk_count / insights.total_members) * 100}%`, backgroundColor: COLORS.amber }} title="Medium Risk"></div>
              <div style={{ ...styles.barSegment, width: `${(insights.high_risk_count / insights.total_members) * 100}%`, backgroundColor: COLORS.rose }} title="High Risk"></div>
            </div>
            <div style={styles.legend}>
              <div style={styles.legendItem}><span style={{ ...styles.dot, backgroundColor: COLORS.emerald }}></span> Low</div>
              <div style={styles.legendItem}><span style={{ ...styles.dot, backgroundColor: COLORS.amber }}></span> Med</div>
              <div style={styles.legendItem}><span style={{ ...styles.dot, backgroundColor: COLORS.rose }}></span> High</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* 4. Basic Charts Section */}
      <div style={styles.chartsGrid}>
        <motion.div variants={item} style={styles.chartContainer}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Risk Breakdown</h3>
          </div>
          <RiskBreakdownChart insights={insights} />
        </motion.div>

        <motion.div variants={item} style={styles.chartContainer}>
          <div style={styles.cardHeader}>
            <h3 style={styles.cardTitle}>Demographic Insights</h3>
          </div>
          <AgeDistributionChart insights={insights} />
        </motion.div>
      </div>

      {/* 5. NEW: Social Connection Impact Analysis */}
      <motion.div variants={item} style={styles.fullWidthChart}>
        <div style={styles.chartHeader}>
          <div>
            <h3 style={styles.chartTitle}>Social Connection Impact</h3>
            <p style={styles.chartSubtitle}>How workout partners and referral sources affect first-month retention</p>
          </div>
        </div>
        <SocialConnectionChart predictions={predictions} />
      </motion.div>

      {/* 6. NEW: Membership Type Performance Dashboard */}
      <motion.div variants={item} style={styles.fullWidthChart}>
        <div style={styles.chartHeader}>
          <div>
            <h3 style={styles.chartTitle}>Membership Type Performance</h3>
            <p style={styles.chartSubtitle}>Comparative analysis of Basic, Premium, and Annual membership retention</p>
          </div>
        </div>
        <MembershipTypeChart predictions={predictions} />
      </motion.div>

    </motion.div>
  );
}

const styles = {
  pageContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '32px',
  },
  headerSection: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '8px',
  },
  title: { fontSize: '24px', fontWeight: '700', color: COLORS.dark, margin: 0 },
  subtitle: { fontSize: '14px', color: COLORS.slate, margin: '4px 0 0 0' },
  aiBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 16px',
    backgroundColor: 'white',
    borderRadius: '12px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
  },
  aiIcon: { fontSize: '20px' },
  aiTitle: { fontSize: '13px', fontWeight: '700', color: COLORS.dark },
  aiSub: { fontSize: '11px', color: COLORS.emerald, fontWeight: '600' },

  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: '20px',
  },
  metricCard: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
  },
  iconWrapper: {
    width: '40px',
    height: '40px',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '20px',
    marginBottom: '16px',
  },
  metricValue: { fontSize: '32px', fontWeight: '800', color: COLORS.dark, marginBottom: '4px' },
  metricLabel: { fontSize: '14px', fontWeight: '600', color: COLORS.slate },
  metricSub: { fontSize: '11px', color: '#94a3b8', marginTop: '4px' },

  middleGrid: {
    display: 'grid',
    gridTemplateColumns: '1.5fr 1fr',
    gap: '24px',
  },
  actionCard: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
  },
  summaryCard: {
    backgroundColor: COLORS.dark,
    padding: '24px',
    borderRadius: '16px',
    color: 'white',
  },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' },
  cardTitle: { fontSize: '16px', fontWeight: '700', margin: 0 },
  cardDesc: { fontSize: '14px', color: COLORS.slate, marginBottom: '20px' },
  tag: { fontSize: '10px', backgroundColor: '#f1f5f9', padding: '4px 8px', borderRadius: '6px', color: COLORS.slate, fontWeight: '700' },

  progressContainer: { marginTop: '20px' },
  progressHeader: { display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '8px', opacity: 0.8 },
  multiBar: { height: '10px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '5px', display: 'flex', overflow: 'hidden' },
  barSegment: { height: '100%' },
  legend: { display: 'flex', gap: '16px', marginTop: '16px' },
  legendItem: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', opacity: 0.9 },
  dot: { width: '8px', height: '8px', borderRadius: '50%' },

  chartsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '24px',
  },
  chartContainer: {
    backgroundColor: 'white',
    padding: '24px',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
  },

  // NEW: Full-width chart styles
  fullWidthChart: {
    backgroundColor: 'white',
    padding: '28px',
    borderRadius: '16px',
    border: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
  },
  chartHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '24px',
  },
  chartTitle: {
    fontSize: '18px',
    fontWeight: '700',
    color: COLORS.dark,
    margin: 0,
  },
  chartSubtitle: {
    fontSize: '13px',
    color: COLORS.slate,
    margin: '4px 0 0 0',
  },
  newBadge: {
    fontSize: '10px',
    fontWeight: '800',
    padding: '4px 10px',
    borderRadius: '6px',
    backgroundColor: '#dcfce7',
    color: '#166534',
    letterSpacing: '0.5px',
  },
};

export default OverviewTab;