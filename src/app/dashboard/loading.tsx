export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="paper-card h-28 animate-pulse rounded-3xl bg-white" />
      <div className="mt-8 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="paper-card h-36 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    </div>
  );
}
