import { useMemo } from 'react'
import { Button } from './Button'

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, '0'))

function parseTime(value) {
  const raw = String(value || '').trim()
  const m12 = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)
  if (m12) {
    return {
      hour: String(Number(m12[1])).padStart(2, '0'),
      minute: m12[2],
      period: m12[3].toUpperCase(),
    }
  }

  const m24 = raw.match(/^(\d{1,2}):(\d{2})$/)
  if (m24) {
    const hh = Number(m24[1])
    const mm = m24[2]
    const period = hh >= 12 ? 'PM' : 'AM'
    const h12 = hh % 12 || 12
    return {
      hour: String(h12).padStart(2, '0'),
      minute: mm,
      period,
    }
  }

  return { hour: '09', minute: '00', period: 'AM' }
}

function buildTime(hour, minute, period) {
  return `${hour}:${minute} ${period}`
}

export function CustomTimePicker({ value, onChange, disabled = false }) {
  const parsed = useMemo(() => parseTime(value), [value])

  const setPart = (patch) => {
    const next = {
      hour: patch.hour ?? parsed.hour,
      minute: patch.minute ?? parsed.minute,
      period: patch.period ?? parsed.period,
    }
    onChange(buildTime(next.hour, next.minute, next.period))
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-2">
      <select
        value={parsed.hour}
        onChange={(e) => setPart({ hour: e.target.value })}
        disabled={disabled}
        className="appearance-none rounded-md border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-2 py-1.5 text-sm text-gray-900 dark:text-white"
      >
        {HOURS.map((hour) => (
          <option key={hour} value={hour}>{hour}</option>
        ))}
      </select>

      <span className="text-sm font-semibold text-gray-600 dark:text-gray-300">:</span>

      <select
        value={parsed.minute}
        onChange={(e) => setPart({ minute: e.target.value })}
        disabled={disabled}
        className="appearance-none rounded-md border border-gray-300 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 px-2 py-1.5 text-sm text-gray-900 dark:text-white"
      >
        {MINUTES.map((minute) => (
          <option key={minute} value={minute}>{minute}</option>
        ))}
      </select>

      <div className="ml-1 flex items-center gap-1">
        <Button size="sm" variant={parsed.period === 'AM' ? 'primary' : 'secondary'} onClick={() => setPart({ period: 'AM' })} disabled={disabled}>
          AM
        </Button>
        <Button size="sm" variant={parsed.period === 'PM' ? 'primary' : 'secondary'} onClick={() => setPart({ period: 'PM' })} disabled={disabled}>
          PM
        </Button>
      </div>
    </div>
  )
}
