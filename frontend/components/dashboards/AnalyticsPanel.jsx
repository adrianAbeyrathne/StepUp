import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart,
  LineChart,
  PieChart,
  TrendingUp,
  Users,
  FileText,
  Calendar,
  Eye,
} from 'lucide-react'
import { mockUsers, mockMaterials, mockSessions, mockClassrooms } from '../../data/mockData'
import { useAuth } from '../../context/AuthContext'

// Simple chart components (in a real app, use Chart.js or Recharts)
function SimpleBarChart({ data, title }) {
  const maxValue = Math.max(...data.map((d) => d.value))

  return (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
      <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h3>
      <div className="space-y-4">
        {data.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between mb-1">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {item.label}
              </span>
              <span className="text-sm font-semibold text-gray-900 dark:text-white">
                {item.value}
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-primary-600 h-2 rounded-full"
                style={{
                  width: `${(item.value / maxValue) * 100}%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, trend, color }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
          {trend}
        </span>
      </div>
      <p className="text-2xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>
      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{label}</p>
    </motion.div>
  )
}

export function AnalyticsPanel() {
  const { currentUser } = useAuth()
  const [range, setRange] = useState('monthly')
  const [amountFilter, setAmountFilter] = useState('all')
  const [filterDate, setFilterDate] = useState('')
  const [analytics, setAnalytics] = useState(null)
  const [payments, setPayments] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  const authHeaders = useMemo(() => {
    const savedToken = localStorage.getItem('authToken') || ''
    const fallbackToken = currentUser?.id ? `mock_token_${currentUser.id}` : ''
    const token = savedToken || fallbackToken

    return {
      Authorization: `Bearer ${token}`,
      'x-user-email': currentUser?.email || '',
      'x-user-name': currentUser?.fullName || currentUser?.name || '',
      'x-user-role': currentUser?.role || 'admin',
    }
  }, [currentUser?.id, currentUser?.email, currentUser?.fullName, currentUser?.name, currentUser?.role])

  useEffect(() => {
    if (filterDate && range !== 'daily') {
      setRange('daily')
    }
  }, [filterDate, range])

  useEffect(() => {
    if (range !== 'daily' && filterDate) {
      setFilterDate('')
    }
  }, [range, filterDate])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      if (!currentUser?.id) return
      setIsLoading(true)
      try {
        const query = new URLSearchParams({
          range,
          amount: amountFilter,
          months: '6',
          years: '5',
          date: filterDate || '',
        })

        const [overviewRes, paymentsRes] = await Promise.all([
          fetch(`/api/admin/analytics/overview?${query.toString()}`, {
            headers: authHeaders,
          }),
          fetch(`/api/admin/analytics/payments?${query.toString()}&limit=8`, {
            headers: authHeaders,
          }),
        ])

        const overviewPayload = await overviewRes.json().catch(() => ({}))
        const paymentsPayload = await paymentsRes.json().catch(() => ({}))

        if (!cancelled && overviewRes.ok) {
          setAnalytics(overviewPayload?.data || null)
        }
        if (!cancelled && paymentsRes.ok) {
          setPayments(paymentsPayload?.data?.payments || [])
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [currentUser?.id, authHeaders, range, amountFilter, filterDate])

  const trafficData = useMemo(() => {
    return Array.isArray(analytics?.traffic)
      ? analytics.traffic.map((item) => ({ label: item.label, value: item.count }))
      : []
  }, [analytics])

  const paymentRevenueData = useMemo(() => {
    return Array.isArray(analytics?.payments)
      ? analytics.payments.map((item) => ({ label: item.label, value: item.totalRevenue }))
      : []
  }, [analytics])

  const tutorCutData = useMemo(() => {
    return Array.isArray(analytics?.payments)
      ? analytics.payments.map((item) => ({ label: item.label, value: item.tutorCut }))
      : []
  }, [analytics])

  const platformCutData = useMemo(() => {
    return Array.isArray(analytics?.payments)
      ? analytics.payments.map((item) => ({ label: item.label, value: item.platformCut }))
      : []
  }, [analytics])
  
  // Calculate statistics
  const totalUsers = mockUsers.length
  const activeUsers = mockUsers.filter((u) => u.status === 'active').length
  const studentCount = mockUsers.filter((u) => u.role === 'student').length
  const tutorCount = mockUsers.filter((u) => u.role === 'tutor').length
  const totalMaterials = mockMaterials.length
  const verifiedMaterials = mockMaterials.filter(
    (m) => m.status === 'verified',
  ).length
  const totalSessions = mockSessions.length
  const totalClassrooms = mockClassrooms.length

  // Material status distribution
  const materialStatusData = [
    {
      label: 'Verified',
      value: mockMaterials.filter((m) => m.status === 'verified').length,
    },
    {
      label: 'Pending',
      value: mockMaterials.filter((m) => m.status === 'pending').length,
    },
    {
      label: 'Under Review',
      value: mockMaterials.filter((m) => m.status === 'under-review').length,
    },
    {
      label: 'Rejected',
      value: mockMaterials.filter((m) => m.status === 'rejected').length,
    },
  ]

  // Content type distribution
  const contentTypeData = [
    {
      label: 'Notes',
      value: mockMaterials.filter((m) => m.contentType === 'Note').length,
    },
    {
      label: 'Past Papers',
      value: mockMaterials.filter((m) => m.contentType === 'Past Paper').length,
    },
    {
      label: 'Summaries',
      value: mockMaterials.filter((m) => m.contentType === 'Summary').length,
    },
    {
      label: 'Recordings',
      value: mockMaterials.filter((m) => m.contentType === 'Recording').length,
    },
  ]

  // User growth trend (mock data)
  const userGrowthData = [
    { label: 'Jan', value: 45 },
    { label: 'Feb', value: 52 },
    { label: 'Mar', value: 68 },
    { label: 'Apr', value: 75 },
    { label: 'May', value: 82 },
    { label: 'Jun', value: totalUsers },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">
          Platform Analytics 📊
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Monitor platform growth and user engagement metrics.
        </p>
      </div>

      <div className="bg-white dark:bg-gray-800 p-5 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Payment Analytics</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Track revenue, tutor cuts, and platform earnings.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={range}
              onChange={(event) => setRange(event.target.value)}
              className="px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
            >
              <option value="daily">Daily</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
            <input
              type="date"
              value={filterDate}
              onChange={(event) => setFilterDate(event.target.value)}
              className="px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
            />
            <select
              value={amountFilter}
              onChange={(event) => setAmountFilter(event.target.value)}
              className="px-3 py-2 rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
            >
              <option value="all">All Amounts</option>
              <option value="under500">Under LKR 500</option>
              <option value="500to1000">LKR 500 - 1000</option>
              <option value="exact1000">Exactly LKR 1000</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                const query = new URLSearchParams({
                  range,
                  amount: amountFilter,
                  months: '6',
                  years: '5',
                  date: filterDate || '',
                })
                const response = await fetch(`/api/admin/analytics/report?${query.toString()}`, {
                  headers: authHeaders,
                })
                if (!response.ok) return
                const blob = await response.blob()
                const url = window.URL.createObjectURL(blob)
                const link = document.createElement('a')
                link.href = url
                link.download = `analytics-report-${Date.now()}.pdf`
                document.body.appendChild(link)
                link.click()
                link.remove()
                window.URL.revokeObjectURL(url)
              }}
              className="px-3 py-2 rounded-md bg-primary-600 text-white text-sm hover:bg-primary-700"
            >
              Download Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <StatCard
            icon={TrendingUp}
            label="Total Revenue"
            value={`LKR ${analytics?.summary?.totalRevenue || 0}`}
            trend={`Payments: ${analytics?.summary?.totalPayments || 0}`}
            color="bg-emerald-600"
          />
          <StatCard
            icon={BarChart}
            label="Tutor Earnings"
            value={`LKR ${analytics?.summary?.totalTutorCut || 0}`}
            trend="Tutor cut 70%"
            color="bg-blue-600"
          />
          <StatCard
            icon={LineChart}
            label="Platform Earnings"
            value={`LKR ${analytics?.summary?.totalPlatformCut || 0}`}
            trend="Platform cut 30%"
            color="bg-purple-600"
          />
          <StatCard
            icon={PieChart}
            label="Avg Payment"
            value={`LKR ${analytics?.summary?.avgPayment || 0}`}
            trend={range === 'yearly' ? 'Yearly view' : 'Monthly view'}
            color="bg-amber-600"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
          <SimpleBarChart data={paymentRevenueData} title="Revenue by Period" />
          <SimpleBarChart data={tutorCutData} title="Tutor Earnings by Period" />
          <SimpleBarChart data={platformCutData} title="Platform Earnings by Period" />
          <SimpleBarChart data={trafficData} title="User Traffic" />
        </div>

        <div className="mt-6">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Recent Payments</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-gray-500 dark:text-gray-400">
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-2 px-2">Date</th>
                  <th className="text-left py-2 px-2">Payer</th>
                  <th className="text-left py-2 px-2">Classroom</th>
                  <th className="text-left py-2 px-2">Amount</th>
                  <th className="text-left py-2 px-2">Tutor Cut</th>
                  <th className="text-left py-2 px-2">Platform Cut</th>
                </tr>
              </thead>
              <tbody>
                {(payments || []).length === 0 && !isLoading ? (
                  <tr>
                    <td className="py-4 px-2 text-gray-500" colSpan={6}>No payments found for this filter.</td>
                  </tr>
                ) : (
                  (payments || []).map((row) => (
                    <tr key={row._id} className="border-b border-gray-100 dark:border-gray-800">
                      <td className="py-2 px-2 text-gray-600 dark:text-gray-300">
                        {row.paidAt ? new Date(row.paidAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="py-2 px-2 text-gray-900 dark:text-gray-100">
                        {row.userName || row.userEmail || 'User'}
                      </td>
                      <td className="py-2 px-2 text-gray-900 dark:text-gray-100">
                        {row.classroomName || 'Classroom'}
                      </td>
                      <td className="py-2 px-2 text-gray-900 dark:text-gray-100">LKR {row.amountLkr || 0}</td>
                      <td className="py-2 px-2 text-gray-600 dark:text-gray-300">LKR {row.tutorCutLkr || 0}</td>
                      <td className="py-2 px-2 text-gray-600 dark:text-gray-300">LKR {row.platformCutLkr || 0}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Users"
          value={totalUsers}
          trend="+12% this month"
          color="bg-blue-600"
        />
        <StatCard
          icon={FileText}
          label="Materials"
          value={totalMaterials}
          trend="+24 this month"
          color="bg-purple-600"
        />
        <StatCard
          icon={Calendar}
          label="Sessions"
          value={totalSessions}
          trend="+8 this month"
          color="bg-amber-600"
        />
        <StatCard
          icon={Eye}
          label="Material Views"
          value={parseInt(Math.random() * 10000)}
          trend="+34% this month"
          color="bg-emerald-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Material Status Distribution */}
        <SimpleBarChart
          data={materialStatusData}
          title="Material Verification Status"
        />

        {/* Content Type Distribution */}
        <SimpleBarChart
          data={contentTypeData}
          title="Content Type Distribution"
        />
      </div>

      {/* User Engagement Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <SimpleBarChart
          data={userGrowthData}
          title="User Growth Trend"
        />

        {/* User Role Distribution */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg border border-gray-200 dark:border-gray-700">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
            User Role Distribution
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Students
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {studentCount} ({Math.round((studentCount / totalUsers) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{
                    width: `${(studentCount / totalUsers) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Tutors
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {tutorCount} ({Math.round((tutorCount / totalUsers) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-emerald-600 h-2 rounded-full"
                  style={{
                    width: `${(tutorCount / totalUsers) * 100}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Active Users
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  {activeUsers} ({Math.round((activeUsers / totalUsers) * 100)}%)
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="bg-amber-600 h-2 rounded-full"
                  style={{
                    width: `${(activeUsers / totalUsers) * 100}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Platform Summary */}
        <div className="bg-gradient-to-br from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 p-6 rounded-lg border border-primary-200 dark:border-primary-800">
          <h3 className="font-semibold text-primary-900 dark:text-primary-100 mb-4">
            Platform Summary
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Total Classrooms
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                {totalClassrooms}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Verified Materials
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                {verifiedMaterials}/{totalMaterials}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Verification Rate
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                {Math.round((verifiedMaterials / totalMaterials) * 100)}%
              </span>
            </div>
            <div className="border-t border-primary-300 dark:border-primary-700 pt-3 flex justify-between">
              <span className="text-primary-800 dark:text-primary-200">
                Platform Health
              </span>
              <span className="font-bold text-primary-900 dark:text-primary-100">
                95%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
