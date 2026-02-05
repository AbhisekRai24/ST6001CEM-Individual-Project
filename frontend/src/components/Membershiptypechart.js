import React from 'react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    Legend,
    Cell
} from 'recharts';

const COLORS = {
    basic: '#64748b',
    premium: '#6366f1',
    annual: '#10b981',
    high: '#f43f5e',
    medium: '#f59e0b',
    low: '#10b981',
};

function MembershipTypeChart({ predictions }) {
    // Calculate comprehensive stats by membership type
    const membershipStats = React.useMemo(() => {
        if (!predictions || predictions.length === 0) return null;

        const types = ['basic', 'premium', 'annual'];
        const stats = {};

        types.forEach(type => {
            const members = predictions.filter(p =>
                (p.membership_type || '').toLowerCase() === type
            );

            if (members.length === 0) {
                stats[type] = null;
                return;
            }

            const highRisk = members.filter(p => p.riskLevel === 'high').length;
            const mediumRisk = members.filter(p => p.riskLevel === 'medium').length;
            const lowRisk = members.filter(p => p.riskLevel === 'low').length;

            // Calculate average attendance across all 4 weeks
            const avgAttendance = members.reduce((sum, m) => {
                const weeklyTotal = (m.week1 || 0) + (m.week2 || 0) + (m.week3 || 0) + (m.week4 || 0);
                return sum + weeklyTotal / 4;
            }, 0) / members.length;

            // Calculate retention probability
            const avgRetention = members.reduce((sum, m) =>
                sum + (m.retentionProbability || 0), 0) / members.length;

            // Calculate average days until churn for high-risk members
            const highRiskMembers = members.filter(p => p.riskLevel === 'high');
            const avgDaysUntilChurn = highRiskMembers.length > 0
                ? highRiskMembers.reduce((sum, m) => sum + (m.predictedDaysUntilChurn || 0), 0) / highRiskMembers.length
                : 0;

            stats[type] = {
                count: members.length,
                retention: avgRetention * 100,
                avgAttendance: avgAttendance,
                highRisk,
                mediumRisk,
                lowRisk,
                avgDaysUntilChurn,
                withPT: members.filter(m => (m.personal_training_sessions || 0) > 0).length,
                withPartner: members.filter(m => m.has_workout_partner).length,
            };
        });

        return stats;
    }, [predictions]);

    // Calculate week-by-week attendance trends
    const weeklyTrends = React.useMemo(() => {
        if (!predictions || predictions.length === 0) return [];

        const types = ['basic', 'premium', 'annual'];
        const trends = [];

        for (let week = 1; week <= 4; week++) {
            const weekData = { week: `Week ${week}` };

            types.forEach(type => {
                const members = predictions.filter(p =>
                    (p.membership_type || '').toLowerCase() === type
                );

                if (members.length > 0) {
                    const avgAttendance = members.reduce((sum, m) =>
                        sum + (m[`week${week}`] || 0), 0) / members.length;
                    weekData[type] = avgAttendance;
                }
            });

            trends.push(weekData);
        }

        return trends;
    }, [predictions]);

    if (!membershipStats || Object.values(membershipStats).every(stat => stat === null)) {
        return (
            <div style={styles.emptyState}>
                <span style={styles.emptyIcon}>📊</span>
                <p>No membership data available yet. Upload member data to see insights.</p>
            </div>
        );
    }

    // Prepare comparison data
    const comparisonData = Object.entries(membershipStats)
        .filter(([_, stats]) => stats !== null)
        .map(([type, stats]) => ({
            type: type.charAt(0).toUpperCase() + type.slice(1),
            retention: stats.retention,
            attendance: stats.avgAttendance,
            count: stats.count,
            rawType: type,
        }));

    const riskDistribution = Object.entries(membershipStats)
        .filter(([_, stats]) => stats !== null)
        .map(([type, stats]) => ({
            type: type.charAt(0).toUpperCase() + type.slice(1),
            high: stats.highRisk,
            medium: stats.mediumRisk,
            low: stats.lowRisk,
            rawType: type,
        }));

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div style={styles.tooltip}>
                    <p style={styles.tooltipTitle}>{data.type} Membership</p>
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

    const TrendTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return (
                <div style={styles.tooltip}>
                    <p style={styles.tooltipTitle}>{label}</p>
                    {payload.map((entry, index) => (
                        <p key={index} style={styles.tooltipStat}>
                            <strong style={{ color: entry.color }}>
                                {entry.name.charAt(0).toUpperCase() + entry.name.slice(1)}:
                            </strong> {entry.value.toFixed(1)} days
                        </p>
                    ))}
                </div>
            );
        }
        return null;
    };

    return (
        <div style={styles.container}>
            {/* Overview Cards */}
            <div style={styles.cardsGrid}>
                {Object.entries(membershipStats)
                    .filter(([_, stats]) => stats !== null)
                    .map(([type, stats]) => (
                        <div key={type} style={styles.typeCard}>
                            <div style={styles.cardHeader}>
                                <span style={{
                                    ...styles.typeIcon,
                                    backgroundColor: `${COLORS[type]}20`,
                                    color: COLORS[type]
                                }}>
                                    {type === 'basic' ? '🎫' : type === 'premium' ? '⭐' : '🏆'}
                                </span>
                                <div>
                                    <div style={styles.typeName}>
                                        {type.charAt(0).toUpperCase() + type.slice(1)}
                                    </div>
                                    <div style={styles.typeCount}>{stats.count} members</div>
                                </div>
                            </div>

                            <div style={styles.cardStats}>
                                <div style={styles.cardStat}>
                                    <span style={styles.cardStatLabel}>Retention</span>
                                    <span style={styles.cardStatValue}>{stats.retention.toFixed(0)}%</span>
                                </div>
                                <div style={styles.cardStat}>
                                    <span style={styles.cardStatLabel}>Attendance</span>
                                    <span style={styles.cardStatValue}>{stats.avgAttendance.toFixed(1)}/wk</span>
                                </div>
                            </div>

                            <div style={styles.riskMini}>
                                <div style={styles.riskMiniBar}>
                                    <div
                                        style={{
                                            ...styles.riskSegment,
                                            width: `${(stats.lowRisk / stats.count) * 100}%`,
                                            backgroundColor: COLORS.low
                                        }}
                                    />
                                    <div
                                        style={{
                                            ...styles.riskSegment,
                                            width: `${(stats.mediumRisk / stats.count) * 100}%`,
                                            backgroundColor: COLORS.medium
                                        }}
                                    />
                                    <div
                                        style={{
                                            ...styles.riskSegment,
                                            width: `${(stats.highRisk / stats.count) * 100}%`,
                                            backgroundColor: COLORS.high
                                        }}
                                    />
                                </div>
                                <div style={styles.riskMiniLabel}>
                                    <span style={{ color: COLORS.high }}>{stats.highRisk}</span> high risk
                                </div>
                            </div>
                        </div>
                    ))}
            </div>

            {/* Comparison Chart */}
            <div style={styles.section}>
                <div style={styles.sectionHeader}>
                    <h4 style={styles.sectionTitle}>Retention & Attendance Comparison</h4>
                </div>

                <div style={styles.chartWrapper}>
                    <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={comparisonData} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                                dataKey="type"
                                tick={{ fontSize: 12, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                            />
                            <YAxis
                                yAxisId="left"
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                                label={{ value: 'Retention %', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748b' } }}
                            />
                            <YAxis
                                yAxisId="right"
                                orientation="right"
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                                label={{ value: 'Days/Week', angle: 90, position: 'insideRight', style: { fontSize: 11, fill: '#64748b' } }}
                            />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend
                                wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                                iconType="circle"
                            />
                            <Bar yAxisId="left" dataKey="retention" name="Retention %" radius={[8, 8, 0, 0]}>
                                {comparisonData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[entry.rawType]} />
                                ))}
                            </Bar>
                            <Bar yAxisId="right" dataKey="attendance" name="Avg Attendance" radius={[8, 8, 0, 0]} opacity={0.6}>
                                {comparisonData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[entry.rawType]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Weekly Attendance Trends */}
            <div style={styles.section}>
                <div style={styles.sectionHeader}>
                    <h4 style={styles.sectionTitle}>Week-by-Week Attendance Trends</h4>
                    <span style={styles.badgeSmall}>First Month Performance</span>
                </div>

                <div style={styles.chartWrapper}>
                    <ResponsiveContainer width="100%" height={240}>
                        <LineChart data={weeklyTrends} margin={{ top: 10, right: 30, left: 10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis
                                dataKey="week"
                                tick={{ fontSize: 12, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                            />
                            <YAxis
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                axisLine={{ stroke: '#e2e8f0' }}
                                label={{ value: 'Days/Week', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: '#64748b' } }}
                            />
                            <Tooltip content={<TrendTooltip />} />
                            <Legend
                                wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                                iconType="line"
                            />
                            {Object.keys(membershipStats)
                                .filter(type => membershipStats[type] !== null)
                                .map(type => (
                                    <Line
                                        key={type}
                                        type="monotone"
                                        dataKey={type}
                                        name={type.charAt(0).toUpperCase() + type.slice(1)}
                                        stroke={COLORS[type]}
                                        strokeWidth={3}
                                        dot={{ fill: COLORS[type], r: 4 }}
                                        activeDot={{ r: 6 }}
                                    />
                                ))}
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Key Insights */}
            <div style={styles.insightsGrid}>
                {(() => {
                    const bestType = comparisonData.reduce((best, current) =>
                        current.retention > best.retention ? current : best
                    );
                    const worstType = comparisonData.reduce((worst, current) =>
                        current.retention < worst.retention ? current : worst
                    );

                    // Calculate average attendance decline across weeks
                    const avgDecline = weeklyTrends.length > 0
                        ? ((weeklyTrends[0].basic + weeklyTrends[0].premium + weeklyTrends[0].annual) / 3 -
                            (weeklyTrends[3].basic + weeklyTrends[3].premium + weeklyTrends[3].annual) / 3)
                        : 0;

                    return (
                        <>
                            {/* <div style={styles.insightCard}>
                                <span style={styles.insightIconLarge}>🏆</span>
                                <div>
                                    <div style={styles.insightLabel}>Strongest Retention</div>
                                    <div style={styles.insightValue}>{bestType.type} Membership</div>
                                    <div style={styles.insightSubtext}>
                                        {bestType.retention.toFixed(0)}% retention • {bestType.attendance.toFixed(1)} days/wk
                                    </div>
                                </div>
                            </div> */}

                            {/* <div style={styles.insightCard}>
                                <span style={styles.insightIconLarge}>📉</span>
                                <div>
                                    <div style={styles.insightLabel}>First Month Pattern</div>
                                    <div style={styles.insightValue}>
                                        -{avgDecline.toFixed(1)} days/wk drop
                                    </div>
                                    <div style={styles.insightSubtext}>
                                        All types decline Week 1→4 (normal pattern)
                                    </div>
                                </div>
                            </div>

                            <div style={styles.insightCard}>
                                <span style={styles.insightIconLarge}>🎯</span>
                                <div>
                                    <div style={styles.insightLabel}>Improvement Target</div>
                                    <div style={styles.insightValue}>{worstType.type} Members</div>
                                    <div style={styles.insightSubtext}>
                                        Boost to {bestType.retention.toFixed(0)}% (+{(bestType.retention - worstType.retention).toFixed(0)}%)
                                    </div>
                                </div>
                            </div> */}
                        </>
                    );
                })()}
            </div>

            {/* Explanation Box */}
            {/* <div style={styles.explanationBox}>
                <div style={styles.explanationHeader}>
                    <span style={styles.explanationIcon}>💡</span>
                    <strong>Understanding the Decline Pattern</strong>
                </div>
                <p style={styles.explanationText}>
                    The week-by-week chart shows a <strong>normal first-month behavior</strong>: new members start enthusiastic (Week 1)
                    but gradually attend less as reality sets in. This decline is expected and happens across all membership types.
                    The key insight is <em>which types decline less</em> - those are your best-value memberships.
                    Focus intervention on Week 3-4 when the drop accelerates.
                </p>
            </div> */}
        </div>
    );
}

const styles = {
    container: {
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
    },
    cardsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '16px',
    },
    typeCard: {
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 1px 3px rgba(0,0,0,0.02)',
    },
    cardHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        marginBottom: '16px',
    },
    typeIcon: {
        width: '40px',
        height: '40px',
        borderRadius: '10px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '20px',
    },
    typeName: {
        fontSize: '15px',
        fontWeight: '700',
        color: '#0f172a',
    },
    typeCount: {
        fontSize: '11px',
        color: '#94a3b8',
        marginTop: '2px',
    },
    cardStats: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '12px',
        marginBottom: '16px',
    },
    cardStat: {
        display: 'flex',
        flexDirection: 'column',
    },
    cardStatLabel: {
        fontSize: '11px',
        color: '#64748b',
        marginBottom: '4px',
    },
    cardStatValue: {
        fontSize: '20px',
        fontWeight: '800',
        color: '#0f172a',
    },
    riskMini: {
        paddingTop: '12px',
        borderTop: '1px solid #e2e8f0',
    },
    riskMiniBar: {
        height: '6px',
        backgroundColor: '#f1f5f9',
        borderRadius: '3px',
        display: 'flex',
        overflow: 'hidden',
        marginBottom: '8px',
    },
    riskSegment: {
        height: '100%',
    },
    riskMiniLabel: {
        fontSize: '11px',
        color: '#64748b',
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
        height: '260px',
    },
    insightsGrid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px',
    },
    insightCard: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '16px',
        backgroundColor: '#f8fafc',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
    },
    insightIconLarge: {
        fontSize: '32px',
    },
    insightLabel: {
        fontSize: '11px',
        color: '#64748b',
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: '0.5px',
    },
    insightValue: {
        fontSize: '16px',
        fontWeight: '800',
        color: '#0f172a',
        marginTop: '4px',
    },
    insightSubtext: {
        fontSize: '12px',
        color: '#94a3b8',
        marginTop: '2px',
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
    explanationBox: {
        padding: '20px',
        backgroundColor: '#eff6ff',
        border: '1px solid #bfdbfe',
        borderRadius: '12px',
        marginTop: '8px',
    },
    explanationHeader: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '14px',
        fontWeight: '700',
        color: '#1e40af',
        marginBottom: '8px',
    },
    explanationIcon: {
        fontSize: '18px',
    },
    explanationText: {
        fontSize: '13px',
        color: '#1e3a8a',
        lineHeight: 1.6,
        margin: 0,
    },
};

export default MembershipTypeChart;