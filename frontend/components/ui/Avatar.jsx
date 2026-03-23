import React from 'react'

export function Avatar({
  src,
  name,
  size = 'md',
  className = '',
  showStatus = false,
}) {
  const safeName = (name || 'U').toString().trim()

  const getInitials = (n) => {
    const safe = (n || 'U').toString().trim()
    if (safe.length === 0) return 'U'
    return safe
      .split(' ')
      .filter(Boolean)
      .map((word) => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  const getColor = (n) => {
    const safe = (n || 'U').toString().trim()
    const colors = [
      'bg-red-100 text-red-600',
      'bg-orange-100 text-orange-600',
      'bg-amber-100 text-amber-600',
      'bg-green-100 text-green-600',
      'bg-emerald-100 text-emerald-600',
      'bg-teal-100 text-teal-600',
      'bg-cyan-100 text-cyan-600',
      'bg-blue-100 text-blue-600',
      'bg-indigo-100 text-indigo-600',
      'bg-violet-100 text-violet-600',
      'bg-purple-100 text-purple-600',
      'bg-fuchsia-100 text-fuchsia-600',
      'bg-pink-100 text-pink-600',
      'bg-rose-100 text-rose-600',
    ]
    if (safe.length === 0) return colors[0]
    let hash = 0
    for (let i = 0; i < safe.length; i++) {
      hash = safe.charCodeAt(i) + ((hash << 5) - hash)
    }
    return colors[Math.abs(hash) % colors.length]
  }

  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-12 w-12 text-base',
    xl: 'h-16 w-16 text-lg',
  }

  const sizeClass = sizeClasses[size] || sizeClasses['md']

  return (
    <div className={`relative inline-block ${className}`}>
      {src ? (
        <img
          src={src}
          alt={safeName}
          className={`rounded-full object-cover ${sizeClass}`}
        />
      ) : (
        <div
          className={`flex items-center justify-center rounded-full font-semibold ${sizeClass} ${getColor(safeName)}`}
        >
          {getInitials(safeName)}
        </div>
      )}
      {showStatus && (
        <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-green-400 ring-2 ring-white dark:ring-gray-900" />
      )}
    </div>
  )
}