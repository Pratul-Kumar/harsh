export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[#F5F1E9] py-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
        <div className="flex items-center justify-between border-b border-[#E6DED1] pb-6">
          <div className="space-y-2">
            <div className="skeleton h-3 w-40 rounded-[4px]" />
            <div className="skeleton h-9 w-64 rounded-[6px]" />
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton h-10 w-24 rounded-[4px]" />
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-[#FFFFFF] border border-[#E6DED1] p-6 space-y-2"
            >
              <div className="skeleton h-3 w-24 rounded-[4px]" />
              <div className="skeleton h-8 w-20 rounded-[4px]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
