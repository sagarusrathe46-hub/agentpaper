export default function WorkLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="h-8 w-44 animate-pulse rounded-xl bg-white" />
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="paper-card h-60 animate-pulse rounded-2xl bg-white p-6" />
        ))}
      </div>
    </div>
  );
}
