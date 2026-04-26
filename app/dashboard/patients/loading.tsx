import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'

export default function PatientsLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="skeleton h-6 w-24 mb-2" />
          <div className="skeleton h-4 w-40" />
        </div>
        <div className="skeleton h-10 w-32 rounded-lg" />
      </div>
      <LoadingSkeleton type="kpi" />
      <div className="flex gap-3">
        <div className="skeleton h-10 flex-1 rounded-lg" />
        <div className="skeleton h-10 w-32 rounded-lg" />
      </div>
      <LoadingSkeleton type="table" rows={8} cols={7} />
    </div>
  )
}
