export default function StaffDetailLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Back button */}
      <div className="skeleton h-8 w-32 rounded-lg" />

      {/* Header Card */}
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="skeleton w-20 h-20 rounded-2xl" />
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-3">
              <div className="skeleton h-6 w-48" />
              <div className="skeleton h-5 w-16 rounded-full" />
            </div>
            <div className="skeleton h-4 w-36" />
            <div className="skeleton h-3 w-56" />
            <div className="flex items-center gap-4 mt-2">
              <div className="skeleton h-3 w-40" />
              <div className="skeleton h-3 w-24" />
              <div className="skeleton h-3 w-20" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="skeleton h-9 w-28 rounded-lg" />
            <div className="skeleton h-9 w-9 rounded-lg" />
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="kpi-card">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="skeleton h-3 w-20" />
                <div className="skeleton h-7 w-14" />
              </div>
              <div className="skeleton w-10 h-10 rounded-xl" />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skeleton h-9 w-28 rounded-lg" />
        ))}
      </div>

      {/* Tab Content */}
      <div className="card">
        <div className="card-header">
          <div className="skeleton h-4 w-36" />
        </div>
        <div className="card-body space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="skeleton h-3 w-28" />
              <div className="skeleton h-3 w-48 flex-1" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
