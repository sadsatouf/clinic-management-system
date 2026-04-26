export default function AppointmentDetailLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Back + Title */}
      <div className="skeleton h-8 w-40 rounded-lg" />
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="skeleton h-6 w-56" />
          <div className="skeleton h-4 w-72" />
        </div>
        <div className="skeleton h-8 w-24 rounded-full" />
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left 3/5 */}
        <div className="lg:col-span-3 space-y-4">
          <div className="card p-4 flex items-center gap-4">
            <div className="skeleton w-14 h-14 rounded-full" />
            <div className="space-y-2 flex-1">
              <div className="skeleton h-4 w-40" />
              <div className="skeleton h-3 w-56" />
            </div>
          </div>
          <div className="card">
            <div className="card-header"><div className="skeleton h-4 w-32" /></div>
            <div className="card-body space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-4">
                  <div className="skeleton h-3 w-24" />
                  <div className="skeleton h-3 w-48 flex-1" />
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <div className="card-header"><div className="skeleton h-4 w-28" /></div>
            <div className="card-body space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="skeleton w-6 h-6 rounded-full" />
                  <div className="skeleton h-3 w-36 flex-1" />
                  <div className="skeleton h-3 w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 2/5 */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-4 space-y-3">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-10 rounded-lg" />
            <div className="skeleton h-10 rounded-lg" />
          </div>
          <div className="card p-4 space-y-3">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-16 rounded-lg" />
          </div>
          <div className="card p-4 space-y-3">
            <div className="skeleton h-4 w-20" />
            <div className="skeleton h-16 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  )
}
