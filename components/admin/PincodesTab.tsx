'use client'

import { useCallback, useEffect, useState } from 'react'
import type { ServiceablePincode } from '@/lib/pincodes'

export default function PincodesTab() {
  const [rows, setRows] = useState<ServiceablePincode[]>([])
  const [prefix, setPrefix] = useState('')
  const [city, setCity] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/pincodes')
    if (!res.ok) return setError('Could not load the pincode list.')
    setRows((await res.json()).pincodes || [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await fetch('/api/admin/pincodes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefix, city }),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.error || 'Could not add the pincode.')
      setPrefix('')
      setCity('')
      await load()
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (row: ServiceablePincode) => {
    setError('')
    const res = await fetch(`/api/admin/pincodes/${row.prefix}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !row.enabled }),
    })
    if (!res.ok) setError(`Could not update ${row.prefix}.`)
    await load()
  }

  return (
    <div>
      <div className="sticky top-0 z-10 border-b border-border bg-surface-alt px-6 py-4">
        <h1 className="text-lg font-bold text-ink">Pincodes</h1>
        <p className="text-xs text-ink-muted">
          Customers can only check out if the first 3 digits of their pincode are enabled here.
        </p>
      </div>

      <div className="max-w-2xl p-6">
        <form onSubmit={add} className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-white p-4">
          <input
            aria-label="First 3 digits of pincode"
            placeholder="First 3 digits"
            inputMode="numeric"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value.replace(/\D/g, '').slice(0, 3))}
            className="w-32 rounded-lg border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <input
            aria-label="City shown to customers"
            placeholder="City shown"
            value={city}
            maxLength={60}
            onChange={(e) => setCity(e.target.value)}
            className="min-w-40 flex-1 rounded-lg border border-border px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || prefix.length !== 3 || city.trim().length < 2}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Add new
          </button>
        </form>
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}

        <table className="mt-4 w-full overflow-hidden rounded-xl border border-border bg-white text-sm">
          <thead>
            <tr className="text-left text-[11px] font-bold uppercase text-ink-soft">
              <th className="px-4 py-3">Prefix</th>
              <th className="px-4 py-3">City shown</th>
              <th className="px-4 py-3 text-right">Enabled</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.prefix} className="border-t border-border">
                <td className={`px-4 py-3 font-semibold ${r.enabled ? 'text-ink' : 'text-ink-soft'}`}>{r.prefix}</td>
                <td className={`px-4 py-3 ${r.enabled ? 'text-ink' : 'text-ink-soft'}`}>{r.city}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={r.enabled}
                    aria-label={`Delivery to ${r.prefix} ${r.city}`}
                    onClick={() => toggle(r)}
                    className={`relative inline-block h-6 w-11 rounded-full transition-colors ${r.enabled ? 'bg-primary' : 'bg-ink-soft/40'}`}
                  >
                    <span
                      className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${r.enabled ? 'translate-x-5' : ''}`}
                    />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
