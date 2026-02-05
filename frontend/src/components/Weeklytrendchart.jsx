import { useState } from 'react';

function WeeklyTrendChart({ member }) {
    const [hoveredPoint, setHoveredPoint] = useState(null);

    if (!member) {
        return (
            <div style={{
                background: "white",
                padding: "24px",
                borderRadius: "12px",
                border: "1px solid #e5e7eb",
                textAlign: "center"
            }}>
                <p style={{ color: "#6b7280", margin: 0 }}>Select a member to view attendance trend</p>
            </div>
        );
    }

    // Get weekly data
    const weeklyData = [
        { week: 1, days: member.week1 || 0, label: 'Week 1' },
        { week: 2, days: member.week2 || 0, label: 'Week 2' },
        { week: 3, days: member.week3 || 0, label: 'Week 3' },
        { week: 4, days: member.week4 || 0, label: 'Week 4 (Current)' }
    ];

    // Calculate statistics
    const totalDays = weeklyData.reduce((sum, w) => sum + w.days, 0);
    const avgDays = (totalDays / 4).toFixed(1);
    const trend = weeklyData[3].days - weeklyData[0].days;
    const bestWeek = Math.max(...weeklyData.map(w => w.days));
    const worstWeek = Math.min(...weeklyData.map(w => w.days));

    // Chart dimensions
    const chartWidth = 500;
    const chartHeight = 280;
    const padding = { top: 20, right: 40, bottom: 50, left: 50 };
    const plotWidth = chartWidth - padding.left - padding.right;
    const plotHeight = chartHeight - padding.top - padding.bottom;

    // Scale functions
    const xScale = (weekIndex) => padding.left + (weekIndex * plotWidth) / 3;
    const yScale = (days) => padding.top + plotHeight - (days / 7) * plotHeight;

    // Create path for the line
    const linePath = weeklyData.map((point, idx) => {
        const x = xScale(idx);
        const y = yScale(point.days);
        return idx === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
    }).join(' ');

    // Create area fill path
    const areaPath = `${linePath} L ${xScale(3)} ${padding.top + plotHeight} L ${xScale(0)} ${padding.top + plotHeight} Z`;

    // Determine trend status
    const getTrendStatus = () => {
        if (trend > 0) return { text: 'Improving', color: '#10b981', emoji: '📈', bg: '#f0fdf4' };
        if (trend < 0) return { text: 'Declining', color: '#ef4444', emoji: '📉', bg: '#fef2f2' };
        return { text: 'Stable', color: '#6b7280', emoji: '➡️', bg: '#f9fafb' };
    };

    const trendStatus = getTrendStatus();

    // Get point color based on attendance
    const getPointColor = (days) => {
        if (days === 0) return '#ef4444';
        if (days <= 2) return '#f97316';
        if (days <= 4) return '#fbbf24';
        return '#22c55e';
    };

    return (
        <div style={{
            background: "white",
            padding: "24px",
            borderRadius: "12px",
            border: "1px solid #e5e7eb",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)"
        }}>
            {/* Header */}
            <div style={{ marginBottom: "20px" }}>
                <h3 style={{
                    fontSize: "18px",
                    fontWeight: "700",
                    color: "#111827",
                    margin: "0 0 8px 0",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                }}>
                    <span>📈</span>
                    <span>Weekly Attendance Trend</span>
                </h3>
                <p style={{
                    fontSize: "14px",
                    color: "#6b7280",
                    margin: 0
                }}>
                    {member.name}'s attendance pattern over 4 weeks
                </p>
            </div>

            {/* Stats Row */}
            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: "12px",
                marginBottom: "24px"
            }}>
                <div style={{
                    padding: "12px",
                    background: "#eff6ff",
                    border: "2px solid #bfdbfe",
                    borderRadius: "8px",
                    textAlign: "center"
                }}>
                    <div style={{ fontSize: "24px", fontWeight: "700", color: "#2563eb" }}>
                        {avgDays}
                    </div>
                    <div style={{ fontSize: "12px", color: "#1e40af", fontWeight: "600" }}>
                        Average Days
                    </div>
                </div>

                <div style={{
                    padding: "12px",
                    background: trendStatus.bg,
                    border: `2px solid ${trendStatus.color}40`,
                    borderRadius: "8px",
                    textAlign: "center"
                }}>
                    <div style={{ fontSize: "24px", fontWeight: "700", color: trendStatus.color }}>
                        {trend > 0 ? '+' : ''}{trend}
                    </div>
                    <div style={{ fontSize: "12px", color: trendStatus.color, fontWeight: "600" }}>
                        {trendStatus.emoji} {trendStatus.text}
                    </div>
                </div>

                <div style={{
                    padding: "12px",
                    background: "#f0fdf4",
                    border: "2px solid #bbf7d0",
                    borderRadius: "8px",
                    textAlign: "center"
                }}>
                    <div style={{ fontSize: "24px", fontWeight: "700", color: "#16a34a" }}>
                        {bestWeek}
                    </div>
                    <div style={{ fontSize: "12px", color: "#15803d", fontWeight: "600" }}>
                        Best Week
                    </div>
                </div>

                <div style={{
                    padding: "12px",
                    background: "#fef2f2",
                    border: "2px solid #fecaca",
                    borderRadius: "8px",
                    textAlign: "center"
                }}>
                    <div style={{ fontSize: "24px", fontWeight: "700", color: "#dc2626" }}>
                        {worstWeek}
                    </div>
                    <div style={{ fontSize: "12px", color: "#991b1b", fontWeight: "600" }}>
                        Worst Week
                    </div>
                </div>
            </div>

            {/* Chart */}
            <div style={{
                background: "#f9fafb",
                padding: "20px",
                borderRadius: "10px",
                border: "1px solid #e5e7eb"
            }}>
                <svg width={chartWidth} height={chartHeight} style={{ overflow: 'visible' }}>
                    {/* Grid lines */}
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((day) => (
                        <g key={day}>
                            <line
                                x1={padding.left}
                                y1={yScale(day)}
                                x2={chartWidth - padding.right}
                                y2={yScale(day)}
                                stroke="#e5e7eb"
                                strokeWidth="1"
                                strokeDasharray={day === 0 ? "0" : "4,4"}
                            />
                            <text
                                x={padding.left - 10}
                                y={yScale(day) + 4}
                                textAnchor="end"
                                fontSize="12"
                                fill="#6b7280"
                                fontWeight="600"
                            >
                                {day}
                            </text>
                        </g>
                    ))}

                    {/* Area fill */}
                    <path
                        d={areaPath}
                        fill="url(#areaGradient)"
                        opacity="0.2"
                    />

                    {/* Gradient definition */}
                    <defs>
                        <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
                        </linearGradient>
                    </defs>

                    {/* Line */}
                    <path
                        d={linePath}
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />

                    {/* Data points */}
                    {weeklyData.map((point, idx) => {
                        const x = xScale(idx);
                        const y = yScale(point.days);
                        const isHovered = hoveredPoint === idx;

                        return (
                            <g key={idx}>
                                {/* Point */}
                                <circle
                                    cx={x}
                                    cy={y}
                                    r={isHovered ? 8 : 6}
                                    fill={getPointColor(point.days)}
                                    stroke="white"
                                    strokeWidth="3"
                                    style={{
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseEnter={() => setHoveredPoint(idx)}
                                    onMouseLeave={() => setHoveredPoint(null)}
                                />

                                {/* Week label */}
                                <text
                                    x={x}
                                    y={padding.top + plotHeight + 25}
                                    textAnchor="middle"
                                    fontSize="13"
                                    fill="#374151"
                                    fontWeight="600"
                                >
                                    Week {point.week}
                                </text>

                                {/* Value label on hover */}
                                {isHovered && (
                                    <g>
                                        <rect
                                            x={x - 30}
                                            y={y - 35}
                                            width="60"
                                            height="26"
                                            fill="#111827"
                                            rx="6"
                                        />
                                        <text
                                            x={x}
                                            y={y - 17}
                                            textAnchor="middle"
                                            fontSize="14"
                                            fill="white"
                                            fontWeight="700"
                                        >
                                            {point.days} days
                                        </text>
                                    </g>
                                )}
                            </g>
                        );
                    })}

                    {/* Y-axis label */}
                    <text
                        x={padding.left - 35}
                        y={padding.top + plotHeight / 2}
                        textAnchor="middle"
                        fontSize="13"
                        fill="#6b7280"
                        fontWeight="600"
                        transform={`rotate(-90, ${padding.left - 35}, ${padding.top + plotHeight / 2})`}
                    >
                        Days per Week
                    </text>
                </svg>
            </div>

            {/* Hover info */}
            {hoveredPoint !== null && (
                <div style={{
                    marginTop: "16px",
                    padding: "12px 16px",
                    background: "#f0f9ff",
                    border: "2px solid #bfdbfe",
                    borderRadius: "8px",
                    fontSize: "13px",
                    color: "#1e40af",
                    fontWeight: "600"
                }}>
                    📊 {weeklyData[hoveredPoint].label}: <strong>{weeklyData[hoveredPoint].days} days</strong> of gym attendance
                </div>
            )}

            {/* Insights */}
            <div style={{
                marginTop: "16px",
                padding: "16px",
                background: trend < 0 ? "#fef2f2" : trend > 0 ? "#f0fdf4" : "#f9fafb",
                border: `2px solid ${trend < 0 ? "#fecaca" : trend > 0 ? "#bbf7d0" : "#e5e7eb"}`,
                borderRadius: "8px"
            }}>
                <div style={{
                    fontSize: "14px",
                    fontWeight: "700",
                    color: "#111827",
                    marginBottom: "8px"
                }}>
                    💡 Quick Insights
                </div>
                <div style={{ fontSize: "13px", color: "#374151", lineHeight: "1.6" }}>
                    {trend < -2 && (
                        <div>
                            <strong style={{ color: "#dc2626" }}>⚠️ Alert:</strong> Attendance dropped by {Math.abs(trend)} days from Week 1 to Week 4. This member needs immediate attention!
                        </div>
                    )}
                    {trend >= -2 && trend < 0 && (
                        <div>
                            <strong style={{ color: "#f59e0b" }}>⚠️ Warning:</strong> Slight decline in attendance. Consider reaching out to check in.
                        </div>
                    )}
                    {trend > 0 && trend <= 2 && (
                        <div>
                            <strong style={{ color: "#10b981" }}>✅ Good:</strong> Attendance is improving! Keep encouraging this member.
                        </div>
                    )}
                    {trend > 2 && (
                        <div>
                            <strong style={{ color: "#10b981" }}>🎉 Excellent:</strong> Great improvement! This member is building a strong habit.
                        </div>
                    )}
                    {trend === 0 && (
                        <div>
                            <strong style={{ color: "#6b7280" }}>➡️ Stable:</strong> Consistent attendance pattern. {avgDays >= 4 ? "Doing well!" : "Could benefit from motivation."}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default WeeklyTrendChart;