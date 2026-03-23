import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Filter, LayoutGrid, List as ListIcon, Search } from 'lucide-react'
import { MaterialCard } from '../components/materials/MaterialCard'
import { MaterialFilters } from '../components/materials/MaterialFilters'
import { Button } from '../components/ui/Button'
import { mockMaterials } from '../data/mockData'

export function MaterialsLibrary() {
  const [viewMode, setViewMode] = useState('grid')
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)
  const [filters, setFilters] = useState({
    search: '',
    modules: [],
    years: [],
    types: [],
    status: [],
    sortBy: 'newest',
  })

  // Get all materials (mock + uploaded from localStorage)
  const allMaterials = useMemo(() => {
    const uploadedMaterials = JSON.parse(localStorage.getItem('uploadedMaterials') || '[]')
    // Uploaded materials appear at the top (already positioned first due to unshift in upload)
    return [...uploadedMaterials, ...mockMaterials]
  }, [])

  // Filter logic
  const filteredMaterials = allMaterials.filter((material) => {
    if (
      filters.search &&
      !material.title.toLowerCase().includes(filters.search.toLowerCase())
    )
      return false
    if (filters.modules.length && !filters.modules.includes(material.module))
      return false
    if (filters.types.length && !filters.types.includes(material.contentType))
      return false
    if (filters.status.length && !filters.status.includes(material.status))
      return false
    return true
  })

  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-8rem)]">
      {/* Filters Sidebar */}
      <MaterialFilters
        filters={filters}
        onFiltersChange={setFilters}
        isOpen={isFiltersOpen}
        onClose={() => setIsFiltersOpen(false)}
        totalCount={filteredMaterials.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              leftIcon={<Filter className="h-4 w-4" />}
              onClick={() => setIsFiltersOpen(true)}
              className="lg:hidden"
            >
              Filters
            </Button>
            <span className="text-sm text-gray-500 hidden sm:inline-block">
              Showing {filteredMaterials.length} materials
            </span>
          </div>

          <div className="flex items-center gap-2 bg-white dark:bg-gray-800 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}
            >
              <ListIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Results Grid */}
        <div className="flex-1 overflow-y-auto pb-8">
          {filteredMaterials.length > 0 ? (
            <div
              className={`grid gap-4 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}
            >
              {filteredMaterials.map((material) => (
                <MaterialCard
                  key={material.id}
                  material={material}
                  viewMode={viewMode}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="bg-gray-100 dark:bg-gray-800 p-4 rounded-full mb-4">
                <Search className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                No materials found
              </h3>
              <p className="text-gray-500 mt-1">
                Try adjusting your filters or search terms.
              </p>
              <Button
                variant="ghost"
                className="mt-4"
                onClick={() =>
                  setFilters({
                    ...filters,
                    search: '',
                    modules: [],
                    types: [],
                    status: [],
                  })
                }
              >
                Clear all filters
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
