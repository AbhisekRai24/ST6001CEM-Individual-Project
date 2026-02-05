import React from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Cell
} from 'recharts';

const COLORS = {
    withPartner: '#10b981',
    withoutPartner: '#f43f5e',
    referralExcellent: '#10b981',  // Green: 60%+
    referralGood: '#6366f1',        // Blue: 50-59%
    referralPoor: '#f59e0b',        // Amber: <50%
};

function SocialConnectionChart({ predictions }) {
    // Calculate retention stats by workout partner status
    const partnerStats = React.useMemo(() => {
        if (!predictions || predictions.length === 0) return null;

        const withPartner = predictions.filter(p => p.has_workout_partner);
        const withoutPartner = predictions.filter(p => !p.has_workout_partner);

        const calcRetention = (group) => {
            const active = group.filter(p => p.riskLevel !== 'high').length;
            return group.length > 0 ? (active / group.length) * 100 : 0;
        };

        const calcAvgAttendance = (group) => {
            const sum = group.reduce((acc, p) => acc + (p.attendance || 0), 0);
            return group.length > 0 ? sum / group.length : 0;
        };

        return {
            withPartner: {
                count: withPartner.length,
                retention: calcRetention(withPartner),
                avgAttendance: calcAvgAttendance(withPartner),
                highRisk: withPartner.filter(p => p.riskLevel === 'high').length
            },
            withoutPartner: {
                count: withoutPartner.length,
                retention: calcRetention(withoutPartner),
                avgAttendance: calcAvgAttendance(withoutPartner),
                highRisk: withoutPartner.filter(p => p.riskLevel === 'high').length
            }
        };
    }, [predictions]);

    // Calculate retention by referral source
    const referralStats = React.useMemo(() => {
        if (!predictions || predictions.length === 0) return [];

        const sources = {};
        predictions.forEach(p => {
            const source = p.referral_source || 'unknown';
            if (!sources[source]) {
                sources[source] = { total: 0, retained: 0 };
            }
            sources[source].total++;
            if (p.riskLevel !== 'high') {
                sources[source].retained++;
            }
        });

        return Object.entries(sources)
            .map(([source, data]) => ({
                source: source.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                retention: (data.retained / data.total) * 100,
                count: data.total
            }))
            .sort((a, b) => b.retention - a.retention);
    }, [predictions]);

    if (!partnerStats) {
        return (
            <div style={styles.emptyState}>
                <span style={styles.emptyIcon}>📊</span>
                <p>No data available yet. Upload member data to see insights.</p>
            </div>
        );
    }

    const comparisonData = [
        {
            category: 'With Partner',
            retention: partnerStats.withPartner.retention,
            attendance: partnerStats.withPartner.avgAttendance,
            count: partnerStats.withPartner.count
        },
        {
            category: 'Without Partner',
            retention: partnerStats.withoutPartner.retention,
            attendance: partnerStats.withoutPartner.avgAttendance,
            count: partnerStats.withoutPartner.count
        }
    ];

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div style={styles.tooltip}>
                    <p style={styles.tooltipTitle}>{data.category}</p>
                    <p style={styles.tooltipStat}>
                        <strong>Retention:</strong> {data.retention.toFixed(1)}%
                    </p>
                    <p style={styles.tooltipStat}>
                        <strong>Avg Attendance:</strong> {data.attendance.toFixed(1)} days/week
                    </p>
                    <p style={styles.tooltipStat}>
                        <strong>Members:</strong> {data.count}
                    </p>
                </div>
            );
        }
        return null;
    };

    const ReferralTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div style={styles.tooltip}>
                    <p style={styles.tooltipTitle}>{data.source}</p>
                    <p style={styles.tooltipStat}>
                        <strong>Retention:</strong> {data.retention.toFixed(1)}%
                    </p>
                    <p style={styles.tooltipStat}>
                        <strong>Members:</strong> {data.count}
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <div style={styles.container}>
            {/* Partner Impact Section */}
            <div style={styles.section}>
                <div style={styles.sectionHeader}>
                    <h4 style={styles.sectionTitle}>Workout Partner Impact</h4>
                    {/* <span style={styles.badge}>
                        {partnerStats.withPartner.retention > partnerStats.withoutPartner.retention
                            ? `+${(partnerStats.withPartner.retention - partnerStats.withoutPartner.retention).toFixed(0)}% retention boost`
                            : 'Similar retention'
                        }
                    </span> */}
                </div>

                <div style={styles.chartWrapper}>
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                                dataKey="category"
                                tick={{ fontSize: 12, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                            />
                            <YAxis
                                tick={{ fontSize: 12, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                                label={{ value: 'Retention %', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: '#64748b' } }}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="retention" radius={[8, 8, 0, 0]}>
                                {comparisonData.map((entry, index) => (
                                    <Cell
                                        key={`cell-${index}`}
                                        fill={entry.category === 'With Partner' ? COLORS.withPartner : COLORS.withoutPartner}
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Stats Cards */}
                <div style={styles.statsGrid}>
                    <div style={styles.statCard}>
                        <div style={styles.statIcon} role="img" aria-label="with partner">👥</div>
                        <div>
                            <div style={styles.statValue}>{partnerStats.withPartner.count}</div>
                            <div style={styles.statLabel}>With Partner</div>
                            <div style={styles.statSubtext}>
                                {partnerStats.withPartner.highRisk} high risk
                            </div>
                        </div>
                    </div>
                    <div style={styles.statCard}>
                        <div style={styles.statIcon} role="img" aria-label="without partner">🚶</div>
                        <div>
                            <div style={styles.statValue}>{partnerStats.withoutPartner.count}</div>
                            <div style={styles.statLabel}>Without Partner</div>
                            <div style={styles.statSubtext}>
                                {partnerStats.withoutPartner.highRisk} high risk
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Referral Source Section */}
            <div style={styles.section}>
                <div style={styles.sectionHeader}>
                    <h4 style={styles.sectionTitle}>Referral Source Performance</h4>
                    <div style={styles.colorLegend}>
                        <span style={styles.legendItem}>
                            <span style={{ ...styles.legendDot, backgroundColor: COLORS.referralExcellent }}></span>
                            Excellent (60%+)
                        </span>
                        <span style={styles.legendItem}>
                            <span style={{ ...styles.legendDot, backgroundColor: COLORS.referralGood }}></span>
                            Good (50-59%)
                        </span>
                        <span style={styles.legendItem}>
                            <span style={{ ...styles.legendDot, backgroundColor: COLORS.referralPoor }}></span>
                            Needs Work (&lt;50%)
                        </span>
                    </div>
                </div>

                <div style={styles.chartWrapper}>
                    <ResponsiveContainer width="100%" height={280}>
                        <BarChart
                            data={referralStats}
                            margin={{ top: 10, right: 10, left: 10, bottom: 60 }}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                                dataKey="source"
                                tick={{ fontSize: 12, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                                angle={-45}
                                textAnchor="end"
                                height={80}
                            />
                            <YAxis
                                tick={{ fontSize: 12, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                                label={{ value: 'Retention %', angle: -90, position: 'insideLeft', style: { fontSize: 12, fill: '#64748b' } }}
                                domain={[0, 100]}
                            />
                            <Tooltip content={<ReferralTooltip />} />
                            <Bar dataKey="retention" radius={[8, 8, 0, 0]}>
                                {referralStats.map((entry, index) => {
                                    let color;
                                    if (entry.retention >= 60) {
                                        color = COLORS.referralExcellent; // Green
                                    } else if (entry.retention >= 50) {
                                        color = COLORS.referralGood;      // Blue
                                    } else {
                                        color = COLORS.referralPoor;      // Amber
                                    }
                                    return <Cell key={`cell-${index}`} fill={color} />;
                                })}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Referral Stats Grid */}
                <div style={styles.referralGrid}>
                    {referralStats.slice(0, 3).map((stat, idx) => (
                        <div key={idx} style={styles.referralCard}>
                            <div style={styles.referralRank}>#{idx + 1}</div>
                            <div>
                                <div style={styles.referralSource}>{stat.source}</div>
                                <div style={styles.referralStats}>
                                    <span style={styles.referralRetention}>{stat.retention.toFixed(0)}%</span>
                                    <span style={styles.referralCount}>{stat.count} members</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Key Insight */}
            <div style={styles.insightBox}>
                <span style={styles.insightIcon}>💡</span>
                <div>
                    <strong style={styles.insightTitle}>Actionable Insight:</strong>
                    <p style={styles.insightText}>
                        {partnerStats.withPartner.retention > partnerStats.withoutPartner.retention ? (
                            <>
                                Members with workout partners retain at <strong>{partnerStats.withPartner.retention.toFixed(0)}%</strong> vs{' '}
                                <strong>{partnerStats.withoutPartner.retention.toFixed(0)}%</strong> for solo members
                                (a <strong>{((partnerStats.withPartner.retention - partnerStats.withoutPartner.retention) / partnerStats.withoutPartner.retention * 100).toFixed(0)}%</strong> improvement).
                                <strong> Action:</strong> Offer "bring a friend free week" promotions to boost retention.
                            </>
                        ) : (
                            <>
                                Surprisingly, solo and partnered members show similar retention. This suggests your gym culture may already be
                                socially supportive. Focus on optimizing other factors like membership type and referral quality instead.
                            </>
                        )}
                    </p>
                </div>
            </div>
        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
    },
    section: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
    },
    sectionHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    sectionTitle: {
        fontSize: '15px',
        fontWeight: '700',
        color: '#0f172a',
        margin: 0,
    },
    colorLegend: {
        display: 'flex',
        gap: '16px',
        fontSize: '11px',
        color: '#64748b',
    },
    legendItem: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
    },
    legendDot: {
        width: '10px',
        height: '10px',
        borderRadius: '50%',
    },
    badge: {
        fontSize: '11px',
        fontWeight: '700',
        padding: '4px 10px',
        borderRadius: '6px',
        backgroundColor: '#dcfce7',
        color: '#166534',
    },
    badgeSmall: {
        fontSize: '10px',
        fontWeight: '700',
        padding: '3px 8px',
        borderRadius: '5px',
        backgroundColor: '#e0e7ff',
        color: '#3730a3',
    },
    chartWrapper: {
        width: '100%',
        height: '220px',
    },
    statsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, 1fr)',
        gap: '12px',
        marginTop: '8px',
    },
    statCard: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '16px',
        backgroundColor: '#f8fafc',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
    },
    statIcon: {
        fontSize: '24px',
    },
    statValue: {
        fontSize: '24px',
        fontWeight: '800',
        color: '#0f172a',
        lineHeight: 1,
    },
    statLabel: {
        fontSize: '12px',
        fontWeight: '600',
        color: '#64748b',
        marginTop: '4px',
    },
    statSubtext: {
        fontSize: '11px',
        color: '#94a3b8',
        marginTop: '2px',
    },
    insightBox: {
        display: 'flex',
        gap: '12px',
        padding: '16px',
        backgroundColor: '#fef3c7',
        border: '1px solid #fcd34d',
        borderRadius: '12px',
    },
    insightIcon: {
        fontSize: '20px',
        marginTop: '2px',
    },
    insightTitle: {
        fontSize: '13px',
        fontWeight: '700',
        color: '#78350f',
    },
    insightText: {
        fontSize: '13px',
        color: '#78350f',
        margin: '4px 0 0 0',
        lineHeight: 1.5,
    },
    tooltip: {
        backgroundColor: 'white',
        padding: '12px',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
    },
    tooltipTitle: {
        fontSize: '13px',
        fontWeight: '700',
        color: '#0f172a',
        margin: '0 0 8px 0',
    },
    tooltipStat: {
        fontSize: '12px',
        color: '#64748b',
        margin: '4px 0',
    },
    emptyState: {
        textAlign: 'center',
        padding: '40px 20px',
        color: '#94a3b8',
    },
    emptyIcon: {
        fontSize: '48px',
        display: 'block',
        marginBottom: '12px',
    },
    referralGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '12px',
        marginTop: '16px',
    },
    referralCard: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '14px',
        backgroundColor: '#f8fafc',
        borderRadius: '10px',
        border: '1px solid #e2e8f0',
    },
    referralRank: {
        fontSize: '20px',
        fontWeight: '800',
        color: '#6366f1',
        minWidth: '32px',
    },
    referralSource: {
        fontSize: '13px',
        fontWeight: '700',
        color: '#0f172a',
        marginBottom: '4px',
    },
    referralStats: {
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
    },
    referralRetention: {
        fontSize: '16px',
        fontWeight: '800',
        color: '#10b981',
    },
    referralCount: {
        fontSize: '11px',
        color: '#94a3b8',
    },
};

export default SocialConnectionChart;