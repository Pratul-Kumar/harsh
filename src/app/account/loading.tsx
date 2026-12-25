export default function AccountLoading() {
  return (
    <div className="min-h-screen bg-[#F5F1E9] py-10 lg:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-editorial)] p-6 sm:p-8 flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="skeleton h-3 w-28 rounded-[4px]" />
            <div className="skeleton h-8 w-48 rounded-[6px]" />
          </div>
          <div className="skeleton h-10 w-28 rounded-[var(--radius-button)]" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-[#FFFFFF] border border-[#E6DED1] rounded-[var(--radius-product)] p-6 space-y-3"
            >
              <div className="skeleton h-3 w-24 rounded-[4px]" />
              <div className="skeleton h-9 w-16 rounded-[6px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
