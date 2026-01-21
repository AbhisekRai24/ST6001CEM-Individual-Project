import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const COLORS = {
  high: "#ef4444",
  medium: "#facc15",
  low: "#22c55e",
};

function RiskBreakdownChart({ insights }) {
  const data = ["high", "medium", "low"].map((level) => ({
    name: `${level.charAt(0).toUpperCase()}${level.slice(1)}`,
    value: insights[`${level}_risk_count`] ?? 0,
    key: level,
  }));

  return (
    <div className="card chart-card">
      <div className="card__header">
        <h3>Risk Breakdown</h3>
        <p>Distribution of current dropout risk levels</p>
      </div>
      <div className="chart-wrapper">
        <ResponsiveContainer>
          <PieChart>
            <Pie dataKey="value" data={data} outerRadius={110} label>
              {data.map((entry) => (
                <Cell key={entry.key} fill={COLORS[entry.key]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default RiskBreakdownChart;

