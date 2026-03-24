import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Filter, 
  LayoutGrid, 
  List as ListIcon, 
  Search, 
  X,
  SearchX,
  BookOpen,
  ChevronDown
} from 'lucide-react'
import { MaterialCard } from '../components/materials/MaterialCard'
import { MaterialFilters } from '../components/materials/MaterialFilters'
import { Button } from '../components/ui/Button'
import { mockMaterials } from '../data/mockData'

// Highlight component for search terms
function HighlightText({ text, searchTerm }) {
  if (!searchTerm) return text
  
  const parts = text.split(new RegExp(`(${searchTerm})`, 'gi'))
  return parts.map((part, i) => 
    part.toLowerCase() === searchTerm.toLowerCase() 
      ? <span key={i} className="bg-yellow-200 dark:bg-yellow-900/50 font-medium">{part}</span>
      : part
  )
}

// Enhanced Material Card wrapper with highlighting
function HighlightedMaterialCard({ material, viewMode, searchTerm }) {
  return <MaterialCard material={material} viewMode={viewMode} />
}

export function MaterialsLibrary() {
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('materialViewMode') || 'grid'
    } catch {
      return 'grid'
    }
  })
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)
  const [filters, setFilters] = useState({
    search: '',
    contentTypes: [],
    years: [],
    status: [],
    sortBy: 'newest',
  })
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false)

  // Persist view mode to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('materialViewMode', viewMode)
    } catch {
      // Silently fail
    }
  }, [viewMode])

  // Get all materials (mock + uploaded from localStorage)
  const allMaterials = useMemo(() => {
    try {
      const uploadedMaterials = JSON.parse(localStorage.getItem('uploadedMaterials') || '[]')
      return Array.isArray(uploadedMaterials) ? [...uploadedMaterials, ...mockMaterials] : mockMaterials
    } catch {
      return mockMaterials
    }
  }, [])

  // Filter and sort logic
  const filteredAndSorted = useMemo(() => {
    let results = allMaterials.filter((material) => {
      // Search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase()
        if (!material.title?.toLowerCase().includes(searchLower) &&
            !material.module?.toLowerCase().includes(searchLower) &&
            !material.topic?.toLowerCase().includes(searchLower)) {
          return false
        }
      }
      
      // Content type filter
      if (filters.contentTypes.length > 0 && !filters.contentTypes.includes(material.contentType)) {
        return false
      }
      
      // Year filter
      if (filters.years.length > 0) {
        const yearStr = material.year?.toString() || ''
        if (!filters.years.some(y => yearStr.includes(y))) {
          return false
        }
      }
      
      // Status filter
      if (filters.status.length > 0) {
        const materialStatus = material.status?.toLowerCase().replace('_', ' ') || ''
        if (!filters.status.includes(materialStatus)) {
          return false
        }
      }
      
      return true
    })

    // Sort
    const sortMap = {
      'newest': (a, b) => new Date(b.uploadedAt || 0) - new Date(a.uploadedAt || 0),
      'oldest': (a, b) => new Date(a.uploadedAt || 0) - new Date(b.uploadedAt || 0),
      'downloads': (a, b) => (b.downloadCount || 0) - (a.downloadCount || 0),
      'a-z': (a, b) => (a.title || '').localeCompare(b.title || ''),
      'z-a': (a, b) => (b.title || '').localeCompare(a.title || ''),
    }

    const sortFn = sortMap[filters.sortBy] || sortMap.newest
    return results.sort(sortFn)
  }, [allMaterials, filters])

  const totalMaterials = allMaterials.length
  const activeFilters = [
    ...filters.contentTypes.map(t => ({ type: 'contentType', value: t })),
    ...filters.years.map(y => ({ type: 'year', value: y })),
    ...filters.status.map(s => ({ type: 'status', value: s })),
  ]

  const removeFilter = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType === 'contentType' ? 'contentTypes' : filterType === 'year' ? 'years' : 'status']: 
        filterType === 'contentType' 
          ? prev.contentTypes.filter(t => t !== value)
          : filterType === 'year'
          ? prev.years.filter(y => y !== value)
          : prev.status.filter(s => s !== value)
    }))
  }

  const clearAllFilters = () => {
    setFilters({
      search: '',
      contentTypes: [],
      years: [],
      status: [],
      sortBy: 'newest',
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Search Bar */}
      <div className="relative max-w-2xl w-full">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search materials by title, module, or topic..."
            value={filters.search}
            onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
            className="w-full pl-10 pr-4 py-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
          />
          {filters.search && (
            <button
              onClick={() => setFilters(prev => ({ ...prev, search: '' }))}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {filters.search && (
          <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Showing {filteredAndSorted.length} of {totalMaterials} materials
          </div>
        )}
      </div>

      {/* Filter Bar with Badges */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Filter className="h-4 w-4" />}
          onClick={() => setIsFiltersOpen(!isFiltersOpen)}
        >
          Filters
        </Button>

        {/* Sort Dropdown */}
        <div className="relative">
          <button
            onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
            className="px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors flex items-center gap-2 text-gray-700 dark:text-gray-300"
          >
            Sort: {
              filters.sortBy === 'newest' ? 'Newest First' :
              filters.sortBy === 'oldest' ? 'Oldest First' :
              filters.sortBy === 'downloads' ? 'Most Downloaded' :
              filters.sortBy === 'a-z' ? 'A-Z' : 'Z-A'
            }
            <ChevronDown className="h-4 w-4" />
          </button>
          <AnimatePresence>
            {sortDropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="absolute top-full mt-2 left-0 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-10 min-w-48"
              >
                {[
                  { value: 'newest', label: 'Newest First' },
                  { value: 'oldest', label: 'Oldest First' },
                  { value: 'downloads', label: 'Most Downloaded' },
                  { value: 'a-z', label: 'A-Z by Title' },
                  { value: 'z-a', label: 'Z-A by Title' },
                ].map(option => (
                  <button
                    key={option.value}
                    onClick={() => {
                      setFilters(prev => ({ ...prev, sortBy: option.value }))
                      setSortDropdownOpen(false)
                    }}
                    className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 first:rounded-t-lg last:rounded-b-lg transition-colors text-sm ${
                      filters.sortBy === option.value 
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-medium' 
                        : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Active Filter Badges */}
        <AnimatePresence mode="popLayout">
          {activeFilters.map(filter => (
            <motion.div
              key={`${filter.type}-${filter.value}`}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm flex items-center gap-1.5"
            >
              <span className="capitalize">{filter.value}</span>
              <button
                onClick={() => removeFilter(filter.type, filter.value)}
                className="hover:bg-blue-200 dark:hover:bg-blue-800/50 rounded-full p-0.5 transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Clear All Button */}
        {activeFilters.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearAllFilters}
            className="text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20"
          >
            Clear All
          </Button>
        )}

        <div className="flex-1" />

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
          <motion.button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-md transition-colors ${
              viewMode === 'grid' 
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' 
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
            whileHover={{ scale: 1.05 }}
          >
            <LayoutGrid className="h-4 w-4" />
          </motion.button>
          <motion.button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-md transition-colors ${
              viewMode === 'list' 
                ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' 
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
            whileHover={{ scale: 1.05 }}
          >
            <ListIcon className="h-4 w-4" />
          </motion.button>
        </div>
      </div>

      {/* Expandable Filters Sidebar */}
      <AnimatePresence>
        {isFiltersOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-4 overflow-hidden"
          >
            <MaterialFilters
              filters={{
                search: filters.search,
                types: filters.contentTypes,
                years: filters.years,
                status: filters.status,
              }}
              onFiltersChange={(newFilters) => {
                setFilters(prev => ({
                  ...prev,
                  contentTypes: newFilters.types || [],
                  years: newFilters.years || [],
                  status: newFilters.status || [],
                }))
              }}
              totalCount={filteredAndSorted.length}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Section */}
      <div>
        {filteredAndSorted.length === 0 && totalMaterials === 0 ? (
          // Empty Library State
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="bg-gray-100 dark:bg-gray-800 p-6 rounded-full mb-6">
              <BookOpen className="h-16 w-16 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No Materials Yet
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-sm">
              Be the first to upload study materials for your modules!
            </p>
            <Button variant="primary">
              Upload Material
            </Button>
          </motion.div>
        ) : filteredAndSorted.length === 0 ? (
          // No Results State
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-16 text-center"
          >
            <div className="bg-amber-100 dark:bg-amber-900/20 p-6 rounded-full mb-6">
              <SearchX className="h-16 w-16 text-amber-600 dark:text-amber-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
              No materials found for "{filters.search}"
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-sm">
              Try adjusting your search terms or filters.
            </p>
            <Button
              variant="secondary"
              onClick={() => setFilters(prev => ({
                ...prev,
                search: '',
                contentTypes: [],
                years: [],
                status: [],
              }))}
            >
              Clear Search & Filters
            </Button>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${viewMode}-${filteredAndSorted.length}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`grid gap-4 ${
                viewMode === 'grid' 
                  ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' 
                  : 'grid-cols-1'
              }`}
            >
              {filteredAndSorted.map((material, idx) => (
                <motion.div
                  key={material.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <HighlightedMaterialCard
                    material={material}
                    viewMode={viewMode}
                    searchTerm={filters.search}
                  />
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
