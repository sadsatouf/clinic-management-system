'use client'

import { useState, useEffect, useRef } from 'react'
import { Search, X, Loader2, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getApiBase, getStoredToken } from '@/lib/auth-client'

// ═══════════════════════════════════════
// Types
// ═══════════════════════════════════════

interface PatientOption {
  id: string
  name: string
  nameAr: string
  phone: string
  gender: string | null
  dob: string | null
}

interface PatientSearchComboboxProps {
  value: string // selected patient ID
  onChange: (patientId: string, patient: PatientOption | null) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

// ═══════════════════════════════════════
// Component
// ═══════════════════════════════════════

export function PatientSearchCombobox({
  value,
  onChange,
  placeholder = 'ابحث باسم المريض أو رقم الهاتف...',
  disabled = false,
  className,
}: PatientSearchComboboxProps) {
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState<PatientOption[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<PatientOption | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<NodeJS.Timeout | null>(null)

  // ═══════════════════════════════════════
  // Fetch patients from API
  // ═══════════════════════════════════════

  useEffect(() => {
    if (!query || query.length < 2) {
      setOptions([])
      setOpen(false)
      return
    }

    if (debounceRef.current) clearTimeout(debounceRef.current)

    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const apiBase = getApiBase()
        const token = getStoredToken()
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (token) {
          headers['Authorization'] = `Bearer ${token}`
          headers['x-auth-token'] = token
        }
        const res = await fetch(`${apiBase}/patients/search?q=${encodeURIComponent(query)}&limit=10`, {
          credentials: 'include',
          headers,
        })
        const json = await res.json()
        if (json.success && Array.isArray(json.data)) {
          setOptions(json.data)
          setOpen(true)
        }
      } catch {
        setOptions([])
      }
      setLoading(false)
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // ═══════════════════════════════════════
  // Click outside
  // ═══════════════════════════════════════

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ═══════════════════════════════════════
  // Handlers
  // ═══════════════════════════════════════

  const handleSelect = (patient: PatientOption) => {
    setSelectedPatient(patient)
    setQuery('')
    setOpen(false)
    onChange(patient.id, patient)
  }

  const handleClear = () => {
    setSelectedPatient(null)
    setQuery('')
    setOptions([])
    onChange('', null)
    inputRef.current?.focus()
  }

  // ═══════════════════════════════════════
  // Render
  // ═══════════════════════════════════════

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Selected Patient Chip */}
      {selectedPatient && value ? (
        <div className="flex items-center gap-3 px-3 py-2.5 border border-[var(--primary)] bg-[var(--primary-light)] rounded-lg">
          <div className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
            {selectedPatient.nameAr.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">{selectedPatient.nameAr}</p>
            <p className="text-[10px] text-[var(--text-muted)] font-mono">{selectedPatient.phone}</p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 rounded hover:bg-white/50 text-[var(--text-muted)]"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        /* Search Input */
        <div className="relative">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          {loading && (
            <Loader2 size={14} className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] animate-spin" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => options.length > 0 && setOpen(true)}
            placeholder={placeholder}
            disabled={disabled}
            className="w-full ps-10 pe-10 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
          />
        </div>
      )}

      {/* Dropdown */}
      {open && options.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-[var(--border)] rounded-xl shadow-xl max-h-60 overflow-y-auto animate-scale-in">
          {options.map(patient => (
            <button
              key={patient.id}
              type="button"
              onClick={() => handleSelect(patient)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--surface-hover)] transition-colors text-start border-b border-[var(--border-light)] last:border-b-0"
            >
              <div className="w-9 h-9 rounded-full bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-secondary)] text-sm font-bold flex-shrink-0">
                {patient.nameAr.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[var(--text-primary)] truncate">{patient.nameAr}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-[var(--text-muted)] font-mono">{patient.phone}</span>
                  {patient.gender && (
                    <>
                      <span className="text-[11px] text-[var(--text-muted)]">•</span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {patient.gender === 'MALE' ? 'ذكر' : 'أنثى'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No results */}
      {open && options.length === 0 && query.length >= 2 && !loading && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-[var(--border)] rounded-xl shadow-xl p-6 text-center">
          <User size={20} className="mx-auto text-[var(--text-muted)] mb-2" />
          <p className="text-sm text-[var(--text-muted)]">لا يوجد مرضى بهذا الاسم</p>
        </div>
      )}
    </div>
  )
}
