import { createContext, useContext } from 'react'

const ChartDataContext = createContext([])

function toNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function getSeries(data, key) {
  if (!Array.isArray(data) || !key) return []
  return data.map((d) => toNumber(d?.[key]))
}

export function ResponsiveContainer({ width = '100%', height = 300, children }) {
  return (
    <div style={{ width, height }} className="w-full">
      {children}
    </div>
  )
}

export function PieChart({ children }) {
  return (
    <div className="w-full h-full rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-4 overflow-auto">
      {children}
    </div>
  )
}

export function Pie({ data = [], dataKey = 'value' }) {
  const total = data.reduce((sum, item) => sum + toNumber(item?.[dataKey]), 0)

  return (
    <div className="space-y-2">
      {data.map((item, idx) => {
        const value = toNumber(item?.[dataKey])
        const pct = total > 0 ? Math.round((value / total) * 100) : 0
        return (
          <div key={`${item?.name || 'item'}-${idx}`} className="flex items-center justify-between text-sm">
            <span className="text-gray-700 dark:text-gray-300">{item?.name || 'Item'}</span>
            <span className="text-gray-900 dark:text-white font-medium">{value} ({pct}%)</span>
          </div>
        )
      })}
      {!data.length && <p className="text-sm text-gray-500 dark:text-gray-400">No data available.</p>}
    </div>
  )
}

export function Cell() {
  return null
}

export function BarChart({ data = [], children }) {
  return (
    <ChartDataContext.Provider value={data}>
      <div className="w-full h-full rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-4 overflow-auto">
        {children}
      </div>
    </ChartDataContext.Provider>
  )
}

export function Bar({ dataKey = 'value' }) {
  const data = useContext(ChartDataContext)
  const values = getSeries(data, dataKey)
  const max = Math.max(1, ...values)

  return (
    <div className="space-y-2">
      {data.map((item, idx) => {
        const value = values[idx]
        const width = `${Math.round((value / max) * 100)}%`
        return (
          <div key={`${item?.name || 'bar'}-${idx}`}>
            <div className="flex items-center justify-between text-xs mb-1 text-gray-700 dark:text-gray-300">
              <span>{item?.name || 'Item'}</span>
              <span>{value}</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded">
              <div className="h-2 bg-blue-500 rounded" style={{ width }} />
            </div>
          </div>
        )
      })}
      {!data.length && <p className="text-sm text-gray-500 dark:text-gray-400">No data available.</p>}
    </div>
  )
}

export function LineChart({ data = [], children }) {
  return (
    <ChartDataContext.Provider value={data}>
      <div className="w-full h-full rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-4 overflow-auto">
        {children}
      </div>
    </ChartDataContext.Provider>
  )
}

export function Line({ dataKey = 'value' }) {
  const data = useContext(ChartDataContext)
  const values = getSeries(data, dataKey)

  if (!values.length) {
    return <p className="text-sm text-gray-500 dark:text-gray-400">No data available.</p>
  }

  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = Math.max(1, max - min)
  const points = values
    .map((v, idx) => {
      const x = values.length === 1 ? 0 : (idx / (values.length - 1)) * 100
      const y = 100 - ((v - min) / range) * 100
      return `${x},${y}`
    })
    .join(' ')

  return (
    <svg viewBox="0 0 100 100" className="w-full h-full max-h-56" preserveAspectRatio="none">
      <polyline fill="none" stroke="#10B981" strokeWidth="2" points={points} />
    </svg>
  )
}

export function XAxis() {
  return null
}

export function YAxis() {
  return null
}

export function Tooltip() {
  return null
}

export function Legend() {
  return null
}
