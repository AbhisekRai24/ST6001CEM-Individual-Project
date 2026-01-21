import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

function AttendanceChart({ predictions }) {
  const data = [...predictions]
    .sort(
      (a, b) => new Date(a.gymStartDate).getTime() - new Date(b.gymStartDate).getTime()
    )
    .map((item) => ({
      name: item.name.split(" ")[0],
      attendance: item.attendance,
      membershipDays: item.membershipDurationDays,
    }));

  return (
    <div className="card chart-card">
      <div className="card__header">
        <h3>Attendance Trends</h3>
        <p>Weekly Attendance (Sorted by Join Date)</p>
      </div>
      <div className="chart-wrapper">
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="attendance"
              stroke="#2563eb"
              strokeWidth={3}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default AttendanceChart;

