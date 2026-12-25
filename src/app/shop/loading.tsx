export default function ShopLoading() {
  return (
    <div className="min-h-screen bg-[#F5F1E9] py-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="space-y-3 border-b border-[#E6DED1] pb-6">
          <div className="skeleton h-3 w-28 rounded-[4px]" />
          <div className="skeleton h-10 w-64 rounded-[6px]" />
          <div className="skeleton h-4 w-96 max-w-full rounded-[4px]" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-2.5 space-y-3"
            >
              <div className="skeleton aspect-[4/5] w-full rounded-[var(--radius-image)]" />
              <div className="skeleton h-4 w-3/4 rounded-[4px]" />
              <div className="skeleton h-3 w-1/2 rounded-[4px]" />
              <div className="skeleton h-9 w-full rounded-[var(--radius-button)]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
