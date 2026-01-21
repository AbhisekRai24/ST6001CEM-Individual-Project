import { useMemo, useState } from "react";

function ConsistencyHeatmap({ member }) {
    const [hoveredCell, setHoveredCell] = useState(null);

    // Generate 4 weeks × 7 days grid
    const gridData = useMemo(() => {
        if (!member) return [];
        const weeks = [
            member.week1 || 0,
            member.week2 || 0,
            member.week3 || 0,
            member.week4 || 0,
        ];

        return weeks.map((daysAttended, weekIdx) => {
            // Create 7-day array: 1 = attended, 0 = missed
            const days = Array(7).fill(0);
            // Fill in attended days (first N days of the week)
            for (let i = 0; i < Math.min(daysAttended, 7); i++) {
                days[i] = 1;
            }
            return {
                week: `Week ${weekIdx + 1}`,
                weekNumber: weekIdx + 1,
                daysAttended: daysAttended,
                days,
            };
        });
    }, [member]);

    const getColor = (value) => {
        if (value === 0) return "#fee2e2"; // missed - light red
        return "#22c55e"; // attended - green
    };

    const getBorderColor = (value) => {
        if (value === 0) return "#fecaca"; // missed border
        return "#16a34a"; // attended border
    };

    if (!member) {
        return (
            <div style={{
                background: "white",
                padding: "24px",
                borderRadius: "12px",
                border: "1px solid #e5e7eb",
                textAlign: "center"
            }}>
                <p style={{ color: "#6b7280", margin: 0 }}>Select a member to view consistency map</p>
            </div>
        );
    }

    // Calculate stats
    const totalAttended = gridData.reduce((sum, week) => sum + week.daysAttended, 0);
    const totalPossible = 28; // 4 weeks × 7 days
    const consistencyRate = ((totalAttended / totalPossible) * 100).toFixed(0);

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
                    <span>🟩</span>
                    <span>Training Consistency Map</span>
                </h3>
                <p style={{
                    fontSize: "14px",
                    color: "#6b7280",
                    margin: 0
                }}>
                    {member.name}'s weekly attendance pattern
                </p>
            </div>

            {/* Stats Banner */}
            <div style={{
                display: "flex",
                gap: "12px",
                marginBottom: "20px",
                flexWrap: "wrap"
            }}>
                <div style={{
                    flex: 1,
                    minWidth: "120px",
                    padding: "12px",
                    background: "#f0fdf4",
                    border: "2px solid #bbf7d0",
                    borderRadius: "8px",
                    textAlign: "center"
                }}>
                    <div style={{ fontSize: "24px", fontWeight: "700", color: "#16a34a" }}>
                        {totalAttended}/{totalPossible}
                    </div>
                    <div style={{ fontSize: "12px", color: "#15803d", fontWeight: "600" }}>
                        Days Attended
                    </div>
                </div>
                <div style={{
                    flex: 1,
                    minWidth: "120px",
                    padding: "12px",
                    background: "#eff6ff",
                    border: "2px solid #bfdbfe",
                    borderRadius: "8px",
                    textAlign: "center"
                }}>
                    <div style={{ fontSize: "24px", fontWeight: "700", color: "#2563eb" }}>
                        {consistencyRate}%
                    </div>
                    <div style={{ fontSize: "12px", color: "#1e40af", fontWeight: "600" }}>
                        Consistency Rate
                    </div>
                </div>
            </div>

            {/* Day Labels */}
            <div style={{
                display: "grid",
                gridTemplateColumns: "100px repeat(7, 1fr)",
                gap: "8px",
                marginBottom: "12px",
                fontSize: "13px",
                fontWeight: "600",
                color: "#6b7280"
            }}>
                <div></div>
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => (
                    <div key={d} style={{ textAlign: "center" }}>{d}</div>
                ))}
            </div>

            {/* Heatmap Grid */}
            <div style={{ marginBottom: "20px" }}>
                {gridData.map((week) => (
                    <div
                        key={week.week}
                        style={{
                            display: "grid",
                            gridTemplateColumns: "100px repeat(7, 1fr)",
                            gap: "8px",
                            marginBottom: "8px"
                        }}
                    >
                        {/* Week Label */}
                        <div style={{
                            fontSize: "14px",
                            fontWeight: "600",
                            color: "#374151",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px"
                        }}>
                            <span>{week.week}</span>
                            <span style={{
                                fontSize: "11px",
                                color: "#6b7280",
                                background: "#f3f4f6",
                                padding: "2px 6px",
                                borderRadius: "4px"
                            }}>
                                {week.daysAttended}d
                            </span>
                        </div>

                        {/* Day Cells */}
                        {week.days.map((value, dayIdx) => (
                            <div
                                key={dayIdx}
                                onMouseEnter={() => setHoveredCell({ week: week.weekNumber, day: dayIdx + 1, value })}
                                onMouseLeave={() => setHoveredCell(null)}
                                style={{
                                    height: "48px",
                                    background: getColor(value),
                                    border: `2px solid ${getBorderColor(value)}`,
                                    borderRadius: "8px",
                                    transition: "all 0.2s ease",
                                    cursor: "pointer",
                                    transform: hoveredCell?.week === week.weekNumber && hoveredCell?.day === dayIdx + 1
                                        ? "scale(1.1)"
                                        : "scale(1)",
                                    boxShadow: hoveredCell?.week === week.weekNumber && hoveredCell?.day === dayIdx + 1
                                        ? "0 4px 12px rgba(0,0,0,0.15)"
                                        : "0 2px 4px rgba(0,0,0,0.05)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: "20px"
                                }}
                            >
                                {value === 1 ? '✓' : ''}
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            {/* Hover Tooltip */}
            {hoveredCell && (
                <div style={{
                    padding: "12px 16px",
                    background: "#f9fafb",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    marginBottom: "16px",
                    fontSize: "13px",
                    color: "#374151"
                }}>
                    <strong>Week {hoveredCell.week}, Day {hoveredCell.day}:</strong> {
                        hoveredCell.value === 1
                            ? "✅ Attended"
                            : "❌ Missed"
                    }
                </div>
            )}

            {/* Legend */}
            <div style={{
                display: "flex",
                gap: "20px",
                padding: "16px",
                background: "#f9fafb",
                borderRadius: "8px",
                fontSize: "13px",
                color: "#374151",
                fontWeight: "600"
            }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{
                        width: 24,
                        height: 24,
                        background: "#22c55e",
                        border: "2px solid #16a34a",
                        borderRadius: 6,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white",
                        fontSize: "14px"
                    }}>
                        ✓
                    </div>
                    <span>Attended</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{
                        width: 24,
                        height: 24,
                        background: "#fee2e2",
                        border: "2px solid #fecaca",
                        borderRadius: 6
                    }} />
                    <span>Missed</span>
                </div>
            </div>

            {/* Note */}
            <div style={{
                marginTop: "16px",
                padding: "12px",
                background: "#fffbeb",
                border: "1px solid #fef3c7",
                borderRadius: "8px",
                fontSize: "12px",
                color: "#92400e"
            }}>
                ℹ️ <strong>Note:</strong> This visualization assumes members attended the first N days of each week based on their weekly total. Actual attendance days may vary.
            </div>
        </div>
    );
}

export default ConsistencyHeatmap;