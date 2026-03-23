import React from 'react'
import { Clock, CheckCircle, XCircle, Flag, Eye } from 'lucide-react'
import { Badge } from '../ui/Badge'

export function StatusBadge({ status, className = '' }) {
  const config = {
    // lowercase versions
    'pending': {
      variant: 'warning',
      icon: Clock,
      label: 'Pending',
      animate: true,
    },
    'verified': {
      variant: 'success',
      icon: CheckCircle,
      label: 'Verified',
      animate: false,
    },
    'rejected': {
      variant: 'danger',
      icon: XCircle,
      label: 'Rejected',
      animate: false,
    },
    'flagged': {
      variant: 'orange',
      icon: Flag,
      label: 'Flagged',
      animate: false,
    },
    'under-review': {
      variant: 'primary',
      icon: Eye,
      label: 'Under Review',
      animate: true,
    },
    // capitalized versions
    'Pending': {
      variant: 'warning',
      icon: Clock,
      label: 'Pending',
      animate: true,
    },
    'Pending Verification': {
      variant: 'warning',
      icon: Clock,
      label: 'Pending Verification',
      animate: true,
    },
    'Verified': {
      variant: 'success',
      icon: CheckCircle,
      label: 'Verified',
      animate: false,
    },
    'Rejected': {
      variant: 'danger',
      icon: XCircle,
      label: 'Rejected',
      animate: false,
    },
    'Flagged': {
      variant: 'orange',
      icon: Flag,
      label: 'Flagged',
      animate: false,
    },
    'Under Review': {
      variant: 'primary',
      icon: Eye,
      label: 'Under Review',
      animate: true,
    },
    'Active': {
      variant: 'success',
      icon: CheckCircle,
      label: 'Active',
      animate: false,
    },
    'Private': {
      variant: 'warning',
      icon: Flag,
      label: 'Private',
      animate: false,
    },
    'Shared': {
      variant: 'primary',
      icon: Eye,
      label: 'Shared',
      animate: false,
    },
  }

  // Safe lookup — never crashes on unknown status
  const safeStatus = (status || '').toString().trim()
  const statusConfig = config[safeStatus] 
    || config[safeStatus.toLowerCase()] 
    || {
        variant: 'warning',
        icon: Clock,
        label: safeStatus || 'Unknown',
        animate: false,
      }

  const { variant, icon: Icon, label, animate } = statusConfig

  return (
    <Badge variant={variant} className={`gap-1.5 ${className}`}>
      <Icon className={`h-3.5 w-3.5 ${animate ? 'animate-pulse' : ''}`} />
      {label}
    </Badge>
  )
}