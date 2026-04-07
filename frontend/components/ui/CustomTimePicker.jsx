import React, { useState } from 'react'

export function CustomTimePicker({ value, onChange, label }) {
  const parseTime = (timeStr) => {
    if (!timeStr) return { hour: '10', minute: '00', period: 'AM' }
    const parts = timeStr.split(' ')
    const timeParts = (parts[0] || '10:00').split(':')
    return {
      hour: timeParts[0] || '10',
      minute: timeParts[1] || '00',
      period: parts[1] || 'AM',
    }
  }

  const parsed = parseTime(value)
  const [hour, setHour] = useState(parsed.hour)
  const [minute, setMinute] = useState(parsed.minute)
  const [period, setPeriod] = useState(parsed.period)

  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'))
  const minutes = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']

  const handleChange = (h, m, p) => {
    if (onChange) onChange(`${h}:${m} ${p}`)
  }

  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label}
        </label>
      )}
      <div className="flex items-center gap-2">
        <select
          value={hour}
          onChange={(e) => {
            setHour(e.target.value)
            handleChange(e.target.value, minute, period)
          }}
          className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {hours.map((h) => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>

        <span className="text-gray-500 font-bold">:</span>

        <select
          value={minute}
          onChange={(e) => {
            setMinute(e.target.value)
            handleChange(hour, e.target.value, period)
          }}
          className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          {minutes.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <div className="flex rounded-lg overflow-hidden border border-gray-300 dark:border-gray-700">
          {['AM', 'PM'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPeriod(p)
                handleChange(hour, minute, p)
              }}
              className={`px-3 py-2 text-sm font-medium transition-colors ${
                period === p
                  ? 'bg-primary-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}