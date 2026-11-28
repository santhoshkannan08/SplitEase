export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-8 w-56 rounded-lg bg-slate-200" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((item) => <div key={item} className="h-28 rounded-2xl bg-slate-200" />)}
      </div>
      <div className="h-64 rounded-2xl bg-slate-200" />
    </div>
  );
}

export function InlineSkeleton() {
  return <div className="animate-pulse space-y-3">{[1, 2, 3].map((item) => <div key={item} className="h-14 rounded-xl bg-slate-100" />)}</div>;
}
