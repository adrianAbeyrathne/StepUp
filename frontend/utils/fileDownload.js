/**
 * File Download Utilities
 * Handles converting files to downloadable format and triggering downloads
 */

/**
 * Convert File object to base64 data URL
 * @param {File} file - The File object to convert
 * @returns {Promise<string>} - Base64 data URL
 */
export async function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

/**
 * Convert base64 data URL back to Blob
 * @param {string} dataUrl - Base64 data URL
 * @returns {Blob} - Blob object
 */
export function dataUrlToBlob(dataUrl) {
  const arr = dataUrl.split(',')
  const mime = arr[0].match(/:(.*?);/)[1]
  const bstr = atob(arr[1])
  const n = bstr.length
  const u8arr = new Uint8Array(n)
  
  for (let i = 0; i < n; i++) {
    u8arr[i] = bstr.charCodeAt(i)
  }
  
  return new Blob([u8arr], { type: mime })
}

/**
 * Trigger browser download for a file
 * @param {Blob|File} blobOrFile - The file to download
 * @param {string} fileName - The name of the file
 */
export function downloadFile(blobOrFile, fileName) {
  try {
    const url = URL.createObjectURL(blobOrFile)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('Download error:', error)
    throw new Error('Failed to download file')
  }
}

/**
 * Download from base64 data URL
 * @param {string} dataUrl - Base64 data URL
 * @param {string} fileName - The name of the file
 */
export function downloadFromDataUrl(dataUrl, fileName) {
  const blob = dataUrlToBlob(dataUrl)
  downloadFile(blob, fileName)
}

/**
 * Check if file size is within localStorage limits
 * localStorage typically has 5-10MB limit
 * @param {File} file - The file to check
 * @returns {boolean} - True if file is small enough to store
 */
export function isFileSizeOk(file) {
  // Limit to 5MB for safe localStorage storage
  const maxSize = 5 * 1024 * 1024 // 5MB
  return file.size <= maxSize
}

/**
 * Get file size in human-readable format
 * @param {number} bytes - Size in bytes
 * @returns {string} - Formatted size
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
}

function normalizeStatus(status) {
  const raw = String(status || '').trim().toLowerCase()
  if (raw === 'verified') return 'Verified'
  if (raw === 'rejected') return 'Rejected'
  if (raw === 'under review' || raw === 'under-review') return 'Under Review'
  return 'Pending Verification'
}

function uploaderLabel(uploadedBy) {
  if (!uploadedBy) return 'Unknown User'
  if (typeof uploadedBy === 'string') return uploadedBy
  return uploadedBy.fullName || uploadedBy.name || uploadedBy.email || 'Unknown User'
}

export function canDownloadVerifiedMaterial(material, currentUser) {
  const isVerified = normalizeStatus(material?.status) === 'Verified'
  const isLoggedIn = !!currentUser
  return isVerified && isLoggedIn
}

export function buildMaterialPlaceholderContent(material) {
  const uploadedBy = uploaderLabel(material?.uploadedBy)
  const lines = [
    'StepUp Academic Platform',
    '========================',
    `Title: ${material?.title || '-'}`,
    `Module: ${material?.module || '-'}`,
    `Year: ${material?.year || '-'}`,
    `Topic: ${material?.topic || '-'}`,
    `Content Type: ${material?.contentType || '-'}`,
    `Uploaded By: ${uploadedBy}`,
    `Upload Date: ${material?.uploadDate || '-'}`,
    `Verified By: ${material?.verifiedBy || '-'}`,
    `Version: ${material?.version || 1}`,
    '========================',
    `This is a placeholder for: ${material?.fileName || material?.title || 'material.txt'}`,
  ]
  return `${lines.join('\n')}\n`
}

export function triggerTextDownload(content, fileName) {
  const blob = new Blob([content], { type: 'text/plain' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName || 'material.txt'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function incrementMaterialDownloadCount(materialId) {
  if (!materialId) return 0

  let persistedCount = 0
  try {
    const uploadedRaw = localStorage.getItem('uploadedMaterials')
    const uploadedParsed = JSON.parse(uploadedRaw || '[]')
    const uploaded = Array.isArray(uploadedParsed) ? uploadedParsed : []
    const nextUploaded = uploaded.map((item) => {
      if (item?.id?.toString() !== materialId?.toString()) return item
      persistedCount = (Number(item.downloadCount) || 0) + 1
      return { ...item, downloadCount: persistedCount }
    })
    if (nextUploaded.length > 0) {
      localStorage.setItem('uploadedMaterials', JSON.stringify(nextUploaded))
    }
  } catch {
    // ignore parse/write errors
  }

  try {
    const countsRaw = localStorage.getItem('materialDownloadCounts')
    const countsParsed = JSON.parse(countsRaw || '{}')
    const map = countsParsed && typeof countsParsed === 'object' ? countsParsed : {}
    const nextCount = persistedCount > 0 ? persistedCount : (Number(map[materialId]) || 0) + 1
    map[materialId] = nextCount
    localStorage.setItem('materialDownloadCounts', JSON.stringify(map))
    return nextCount
  } catch {
    return persistedCount
  }
}
