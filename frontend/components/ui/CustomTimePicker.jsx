import React, { useEffect, useMemo, useState } from 'react'

export function CustomTimePicker({ value, onChange, label }) {
  const parseTime = (timeStr) => {
    if (!timeStr) return { hour: '9', minute: '00', period: 'AM' }
    const parts = timeStr.split(' ')
    const timeParts = (parts[0] || '9:00').split(':')
    const rawPeriod = String(parts[1] || 'AM').toUpperCase()
    return {
      hour: String(Number(timeParts[0]) || 9),
      minute: String(timeParts[1] || '00').padStart(2, '0'),
      period: rawPeriod === 'PM' ? 'PM' : 'AM',
    }
  }

  const parsed = useMemo(() => parseTime(value), [value])
  const [hour, setHour] = useState(parsed.hour)
  const [minute, setMinute] = useState(parsed.minute)
  const [period, setPeriod] = useState(parsed.period)
  const [isMinuteFocused, setIsMinuteFocused] = useState(false)

  useEffect(() => {
    setHour(parsed.hour)
    setMinute(String(Number(parsed.minute) || 0))
    setPeriod(parsed.period)
  }, [parsed.hour, parsed.minute, parsed.period])

  const clamp = (num, min, max) => Math.min(max, Math.max(min, num))

  const emitChange = (nextHour, nextMinute, nextPeriod) => {
    const safeHour = clamp(Number(nextHour) || 9, 1, 12)
    const safeMinute = clamp(Number(nextMinute) || 0, 0, 59)
    const paddedHour = String(safeHour).padStart(2, '0')
    const paddedMinute = String(safeMinute).padStart(2, '0')
    if (onChange) onChange(`${paddedHour}:${paddedMinute} ${nextPeriod}`)
  }

  const handleHourChange = (e) => {
    const next = e.target.value.replace(/\D/g, '').slice(0, 2)
    setHour(next)
    if (next !== '') emitChange(next, minute, period)
  }

  const handleHourBlur = () => {
    const clampedHour = clamp(Number(hour) || 1, 1, 12)
    const normalizedHour = String(clampedHour)
    setHour(normalizedHour)
    emitChange(normalizedHour, minute, period)
  }

  const handleMinuteChange = (e) => {
    const next = e.target.value.replace(/\D/g, '').slice(0, 2)
    setMinute(next)
    if (next !== '') emitChange(hour, next, period)
  }

  const handleMinuteBlur = () => {
    const clampedMinute = clamp(Number(minute) || 0, 0, 59)
    const normalizedMinute = String(clampedMinute)
    setMinute(normalizedMinute)
    setIsMinuteFocused(false)
    emitChange(hour, normalizedMinute, period)
  }

  const togglePeriod = (p) => {
    setPeriod(p)
    emitChange(hour, minute, p)
  }

  const displayedMinute = isMinuteFocused
    ? minute
    : String(Number(minute) || 0).padStart(2, '0')

  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
          {label}
        </label>
      )}
      
      <div className="flex items-center gap-1.5">
        {/* Time Input Box */}
        <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg px-2.5 py-2 flex-1">
          <input
            type="number"
            min="1"
            max="12"
            value={hour}
            onChange={handleHourChange}
            onBlur={handleHourBlur}
            className="w-7 border-none bg-transparent text-center text-base font-semibold text-gray-900 dark:text-gray-100 outline-none [-moz-appearance:textfield] [&::-webkit-outer-spin-button]:[-webkit-appearance:none] [&::-webkit-inner-spin-button]:[-webkit-appearance:none]"
          />
          <span className="text-base font-semibold text-gray-600 dark:text-gray-400">:</span>
          <input
            type="number"
            min="0"
            max="59"
            value={displayedMinute}
            onChange={handleMinuteChange}
            onFocus={() => setIsMinuteFocused(true)}
            onBlur={handleMinuteBlur}
            className="w-7 border-none bg-transparent text-center text-base font-semibold text-gray-900 dark:text-gray-100 outline-none [-moz-appearance:textfield] [&::-webkit-outer-spin-button]:[-webkit-appearance:none] [&::-webkit-inner-spin-button]:[-webkit-appearance:none]"
          />
        </div>

        {/* AM/PM Toggle Buttons - Stacked */}
        <div className="flex flex-col gap-1">
          {['AM', 'PM'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => togglePeriod(p)}
              style={
                period === p
                  ? { backgroundColor: '#185FA5', borderColor: 'transparent' }
                  : {}
              }
              className={`px-1.5 py-1 text-xs font-medium rounded-md transition-all duration-200 ${
                period === p
                  ? 'text-white border'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700'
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