import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Filter, Search } from 'lucide-react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { mockModules } from '../../data/mockData'

export function MaterialFilters({
  filters,
  onFiltersChange,
  isOpen,
  onClose,
  totalCount,
}) {
  const handleCheckboxChange = (category, value) => {
    const current = filters[category]
    const updated = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value]
    onFiltersChange({
      ...filters,
      [category]: updated,
    })
  }
  const clearFilters = () => {
    onFiltersChange({
      search: '',
      modules: [],
      years: [],
      types: [],
      status: [],
      sortBy: 'newest',
    })
  }
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            onClick={onClose}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 lg:hidden"
          />
          <motion.aside
            initial={{
              x: -300,
            }}
            animate={{
              x: 0,
            }}
            exit={{
              x: -300,
            }}
            className="fixed lg:static inset-y-0 left-0 z-40 w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto"
          >
            <div className="p-6 space-y-8">
              <div className="flex items-center justify-between lg:hidden">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Filters
                </h2>
                <button onClick={onClose}>
                  <X className="h-5 w-5 text-gray-500" />
                </button>
              </div>

              {/* Search */}
              <div>
                <Input
                  placeholder="Search materials..."
                  value={filters.search}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      search: e.target.value,
                    })
                  }
                  leftIcon={<Search className="h-4 w-4" />}
                />
              </div>

              {/* Sort By */}
              <div>
                <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">
                  Sort By
                </label>
                <Select
                  value={filters.sortBy}
                  onChange={(e) =>
                    onFiltersChange({
                      ...filters,
                      sortBy: e.target.value,
                    })
                  }
                  options={[
                    {
                      value: 'newest',
                      label: 'Newest First',
                    },
                    {
                      value: 'downloads',
                      label: 'Most Downloaded',
                    },
                    {
                      value: 'rating',
                      label: 'Highest Rated',
                    },
                  ]}
                />
              </div>

              {/* Modules */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  Modules
                </h3>
                <div className="space-y-2">
                  {mockModules.map((module) => (
                    <label key={module.id} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={filters.modules.includes(module.code)}
                        onChange={() =>
                          handleCheckboxChange('modules', module.code)
                        }
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="ml-2 text-sm text-gray-600 dark:text-gray-300">
                        {module.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Content Type */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  Content Type
                </h3>
                <div className="space-y-2">
                  {['notes', 'past-papers', 'summaries', 'recordings'].map(
                    (type) => (
                      <label key={type} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filters.types.includes(type)}
                          onChange={() => handleCheckboxChange('types', type)}
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="ml-2 text-sm text-gray-600 dark:text-gray-300 capitalize">
                          {type.replace('-', ' ')}
                        </span>
                      </label>
                    ),
                  )}
                </div>
              </div>

              {/* Status */}
              <div>
                <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                  Status
                </h3>
                <div className="space-y-2">
                  {['verified', 'pending', 'under-review', 'flagged'].map(
                    (status) => (
                      <label key={status} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={filters.status.includes(status)}
                          onChange={() =>
                            handleCheckboxChange('status', status)
                          }
                          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="ml-2 text-sm text-gray-600 dark:text-gray-300 capitalize">
                          {status.replace('-', ' ')}
                        </span>
                      </label>
                    ),
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={clearFilters}
                >
                  Clear All Filters
                </Button>
                <p className="text-center text-xs text-gray-500 mt-4">
                  Showing {totalCount} materials
                </p>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
