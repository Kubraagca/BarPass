export function StatCard({ title, value }: { title: string; value: number }) {
  return (
    <div className="card stat-card">
      <span className="muted">{title}</span>
      <strong>{value}</strong>
    </div>
  );
}
