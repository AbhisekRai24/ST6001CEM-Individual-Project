function InsightsPanel({ insights }) {
  const metrics = [
    { label: "Total Members", value: insights.total_members ?? 0 },
    {
      label: "Avg. Retention",
      value: `${Math.round((insights.average_retention_probability ?? 0) * 100)}%`,
    },
    { label: "High Risk", value: insights.high_risk_count ?? 0 },
    { label: "Medium Risk", value: insights.medium_risk_count ?? 0 },
    { label: "Low Risk", value: insights.low_risk_count ?? 0 },
    {
      label: "Avg. Attendance",
      value: `${insights.average_attendance ?? 0} days/wk`,
    },
  ];

  return (
    <section className="insights-panel">
      {metrics.map((metric) => (
        <div className="insights-card" key={metric.label}>
          <p className="insights-card__label">{metric.label}</p>
          <p className="insights-card__value">{metric.value}</p>
        </div>
      ))}
    </section>
  );
}

export default InsightsPanel;

