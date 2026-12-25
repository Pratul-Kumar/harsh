export default function ProductDetailLoading() {
  return (
    <div className="min-h-screen bg-[#F5F1E9] py-10 lg:py-16">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
        <div className="lg:col-span-7 space-y-4">
          <div className="skeleton aspect-[4/5] w-full rounded-[var(--radius-editorial)]" />
        </div>
        <div className="lg:col-span-5 space-y-5">
          <div className="skeleton h-3 w-32 rounded-[4px]" />
          <div className="skeleton h-10 w-3/4 rounded-[6px]" />
          <div className="skeleton h-7 w-36 rounded-[4px]" />
          <div className="skeleton h-20 w-full rounded-[6px]" />
          <div className="grid grid-cols-3 gap-2.5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton h-11 rounded-[6px]" />
            ))}
          </div>
          <div className="skeleton h-12 w-full rounded-[var(--radius-button)]" />
        </div>
      </div>
    </div>
  );
}
