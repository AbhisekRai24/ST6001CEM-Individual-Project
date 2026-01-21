import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

function AgeDistributionChart({ insights }) {
  const order = ["<18", "18-24", "25-34", "35-44", "45-54", "55+", "unknown"];
  const data = order.map((label) => ({
    name: label,
    value: insights.age_groups?.[label] ?? 0,
  }));

  return (
    <div className="card chart-card">
      <div className="card__header">
        <h3>Age Distribution</h3>
        <p>Understand retention trends by age bucket</p>
      </div>
      <div className="chart-wrapper">
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill="#4f46e5" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default AgeDistributionChart;

