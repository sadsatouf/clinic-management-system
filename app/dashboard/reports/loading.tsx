export default function ReportsLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="skeleton h-7 w-32" />
          <div className="skeleton h-4 w-56" />
        </div>
      </div>

      {/* Filters */}
      <div className="card p-5">
        <div className="flex gap-4">
          <div className="skeleton h-10 w-48 rounded-lg" />
          <div className="skeleton h-10 w-32 rounded-lg" />
          <div className="skeleton h-10 w-36 rounded-lg" />
          <div className="skeleton h-10 w-32 rounded-lg" />
        </div>
      </div>

      {/* Executive Summary */}
      <div className="skeleton h-48 rounded-xl" />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-4">
            <div className="space-y-2">
              <div className="skeleton h-3 w-20 mx-auto" />
              <div className="skeleton h-8 w-14 mx-auto" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="skeleton h-72 rounded-xl" />
        <div className="skeleton h-72 rounded-xl" />
      </div>

      {/* Table */}
      <div className="skeleton h-64 rounded-xl" />
    </div>
  )
}
