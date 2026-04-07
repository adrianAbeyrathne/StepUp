import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, LayoutGrid, List, Search, SearchX, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { MaterialCard } from '../components/materials/MaterialCard'
import { mockMaterials } from '../data/mockData'

const TYPE_FILTERS = ['All', 'Notes', 'Past Papers', 'Recordings', 'Summaries']
const YEAR_FILTERS = ['All', 'Year 1', 'Year 2', 'Year 3']
const STATUS_FILTERS = ['All', 'Pending Verification', 'Verified', 'Rejected']

function normalizeType(type) {
  const raw = (type || '').toString().toLowerCase().trim()
  if (raw === 'past papers' || raw === 'past-paper' || raw === 'past-papers') return 'Past Papers'
  if (raw === 'recording' || raw === 'recordings') return 'Recordings'
  if (raw === 'summary' || raw === 'summaries') return 'Summaries'
  return 'Notes'
}

function normalizeStatus(status) {
  const raw = (status || '').toString().toLowerCase().trim()
  if (raw === 'verified') return 'Verified'
  if (raw === 'rejected') return 'Rejected'
  if (raw === 'pending verification' || raw === 'pending') return 'Pending Verification'
  return 'Pending Verification'
}

function normalizeYear(year) {
  const raw = (year || '').toString().toLowerCase().trim()
  if (raw.includes('year 1') || raw.includes('1st')) return 'Year 1'
  if (raw.includes('year 2') || raw.includes('2nd')) return 'Year 2'
  if (raw.includes('year 3') || raw.includes('3rd')) return 'Year 3'
  return year || 'Year 1'
}

function normalizeUploadDate(material) {
  if (material.uploadDate) return material.uploadDate
  if (material.uploadedAt) {
    const parsed = new Date(material.uploadedAt)
    if (!Number.isNaN(parsed.getTime())) return parsed.toLocaleDateString('en-GB')
  }
  return new Date().toLocaleDateString('en-GB')
}

function safeUploadedBy(uploadedBy) {
  if (!uploadedBy) return 'Unknown User'
  if (typeof uploadedBy === 'string') return uploadedBy
  return uploadedBy.fullName || uploadedBy.name || 'Unknown User'
}

function parseDateForSort(material) {
  if (material.uploadDate) {
    const [day, month, year] = material.uploadDate.split('/')
    const parsed = new Date(`${year}-${month}-${day}`)
    if (!Number.isNaN(parsed.getTime())) return parsed.getTime()
  }
  if (material.uploadedAt) {
    const parsed = new Date(material.uploadedAt)
    if (!Number.isNaN(parsed.getTime())) return parsed.getTime()
  }
  return 0
}

function isValidMaterial(material) {
  return !!(
    material &&
    typeof material === 'object' &&
    material.id &&
    material.title &&
    material.module
  )
}

function normalizeMaterial(material) {
  return {
    ...material,
    title: material.title || 'Untitled Material',
    module: material.module || 'Unknown Module',
    contentType: normalizeType(material.contentType),
    year: normalizeYear(material.year),
    status: normalizeStatus(material.status),
    uploadDate: normalizeUploadDate(material),
    uploadedBy:
      typeof material.uploadedBy === 'object'
        ? material.uploadedBy
        : { name: safeUploadedBy(material.uploadedBy) },
    downloadCount: Number(material.downloadCount) || 0,
  }
}

export function MaterialsLibrary() {
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [yearFilter, setYearFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [materials, setMaterials] = useState([])
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('materialViewMode') || 'grid'
    } catch {
      return 'grid'
    }
  })

  useEffect(() => {
    localStorage.setItem('materialViewMode', viewMode)
  }, [viewMode])

  const loadMaterials = () => {
    try {
      let saved = []
      try {
        const raw = localStorage.getItem('uploadedMaterials')
        if (raw) {
          const parsed = JSON.parse(raw)
          saved = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        saved = []
      }

      const mock = Array.isArray(mockMaterials) ? mockMaterials : []

      const all = [...saved, ...mock].filter((m) => m && typeof m === 'object' && m.title)
      return all
    } catch {
      return Array.isArray(mockMaterials) ? mockMaterials : []
    }
  }

  useEffect(() => {
    setMaterials(loadMaterials())

    const reload = () => setMaterials(loadMaterials())
    window.addEventListener('focus', reload)
    window.addEventListener('storage', reload)
    window.addEventListener('stepup-materials-updated', reload)
    return () => {
      window.removeEventListener('focus', reload)
      window.removeEventListener('storage', reload)
      window.removeEventListener('stepup-materials-updated', reload)
    }
  }, [])

  const handleUploadSuccess = () => {
    setMaterials(loadMaterials())
  }

  const allMaterials = useMemo(() => materials.filter(isValidMaterial).map(normalizeMaterial), [materials])

  const filteredMaterials = useMemo(() => {
    const searchValue = search.trim().toLowerCase()

    let result = allMaterials.filter((material) => {
      if (searchValue) {
        const title = (material.title || '').toLowerCase()
        const module = (material.module || '').toLowerCase()
        if (!title.includes(searchValue) && !module.includes(searchValue)) return false
      }

      if (typeFilter !== 'All' && material.contentType !== typeFilter) return false
      if (yearFilter !== 'All' && material.year !== yearFilter) return false
      if (statusFilter !== 'All' && normalizeStatus(material.status) !== statusFilter) return false

      return true
    })

    result = [...result].sort((a, b) => {
      if (sortBy === 'oldest') return parseDateForSort(a) - parseDateForSort(b)
      if (sortBy === 'a-z') return a.title.localeCompare(b.title)
      if (sortBy === 'z-a') return b.title.localeCompare(a.title)
      return parseDateForSort(b) - parseDateForSort(a)
    })

    return result
  }, [allMaterials, search, typeFilter, yearFilter, statusFilter, sortBy])

  const activeFilters = [
    typeFilter !== 'All' ? { key: 'type', label: typeFilter } : null,
    yearFilter !== 'All' ? { key: 'year', label: yearFilter } : null,
    statusFilter !== 'All' ? { key: 'status', label: statusFilter } : null,
  ].filter(Boolean)

  const clearSpecificFilter = (key) => {
    if (key === 'type') setTypeFilter('All')
    if (key === 'year') setYearFilter('All')
    if (key === 'status') setStatusFilter('All')
  }

  return (
    <div className="space-y-6">
      <div className="relative max-w-2xl">
        <Search className="h-4 w-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title or module..."
          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-9 py-2 text-sm text-gray-900 dark:text-white"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-400">Showing {filteredMaterials.length} of {allMaterials.length} materials</p>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {TYPE_FILTERS.map((item) => (
            <button
              key={item}
              onClick={() => setTypeFilter(item)}
              className={`px-3 py-1.5 rounded-full text-sm border ${
                typeFilter === item
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {YEAR_FILTERS.map((item) => (
            <button
              key={item}
              onClick={() => setYearFilter(item)}
              className={`px-3 py-1.5 rounded-full text-sm border ${
                yearFilter === item
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((item) => (
            <button
              key={item}
              onClick={() => setStatusFilter(item)}
              className={`px-3 py-1.5 rounded-full text-sm border ${
                statusFilter === item
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <span
              key={filter.key}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"
            >
              {filter.label}
              <button onClick={() => clearSpecificFilter(filter.key)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="a-z">A-Z</option>
            <option value="z-a">Z-A</option>
          </select>

          <div className="flex items-center rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 p-1">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-gray-100 dark:bg-gray-700' : ''}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-gray-100 dark:bg-gray-700' : ''}`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {allMaterials.length === 0 ? (
        <div className="py-20 text-center">
          <BookOpen className="h-14 w-14 text-gray-400 mx-auto" />
          <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">No Materials Yet</h2>
          <p className="mt-1 text-gray-600 dark:text-gray-400">Be the first to upload study materials for your modules!</p>
          <Button className="mt-5" onClick={() => navigate('/upload')}>Upload Material</Button>
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="py-20 text-center">
          <SearchX className="h-14 w-14 text-gray-400 mx-auto" />
          <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">No materials found for '{search}'</h2>
          <Button
            className="mt-5"
            variant="secondary"
            onClick={() => {
              setSearch('')
              handleUploadSuccess()
              setTypeFilter('All')
              setYearFilter('All')
              setStatusFilter('All')
            }}
          >
            Clear Search
          </Button>
        </div>
      ) : (
        <AnimatePresence mode="popLayout">
          <motion.div
            layout
            className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}
          >
            {filteredMaterials.map((material) => (
              <motion.div key={material.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <MaterialCard material={material} viewMode={viewMode} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
