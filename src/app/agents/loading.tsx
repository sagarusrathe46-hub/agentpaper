export default function AgentsLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="h-6 w-32 animate-pulse rounded-full bg-white" />
      <div className="mt-3 h-10 w-64 animate-pulse rounded-xl bg-white" />
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="paper-card h-72 animate-pulse rounded-2xl bg-white p-5" />
        ))}
      </div>
    </div>
  );
}
