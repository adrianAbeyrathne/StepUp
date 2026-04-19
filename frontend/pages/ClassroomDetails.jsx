import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Activity, ArrowLeft, BookOpen, Calendar, Check, Clock, Copy, Crown, Download, Edit2, ExternalLink, FileText, Link as LinkIcon, Lock, MessageSquare, Plus, Tag, Trash2, Unlock, Upload, User, Users, Video } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { showToast } from '../components/ui/Toast'
import { mockClassrooms } from '../data/mockData'
import { useAuth } from '../context/AuthContext'
import { VideoCall } from '../components/classrooms/VideoCall'
import { ScheduleSessionModal } from '../components/classrooms/ScheduleSessionModal'
import { UserParticipantSelector } from '../components/ui/UserParticipantSelector'
import {
  getRegisteredUsers,
} from '../utils/contentWorkflow'
import { addNotification, addNotificationToUsers } from '../utils/notificationHelper'
import {
  getClassroomUpdateEventName,
  getPendingMembershipEntries,
  resolveJoinRequest,
} from '../utils/classroomCollaboration'

const KEYS = {
  members: 'classroomMembersByClassroom',
  requests: 'classroomJoinRequests',
  materials: 'classroomSharedMaterialsByClassroom',
  discussions: 'classroomDiscussionsByClassroom',
  activity: 'classroomActivityByClassroom',
}

function readArray(key) {
  try { const p = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(p) ? p : [] } catch { return [] }
}
function readMap(key) {
  try { const p = JSON.parse(localStorage.getItem(key) || '{}'); return p && typeof p === 'object' ? p : {} } catch { return {} }
}
function writeMap(key, value) { try { localStorage.setItem(key, JSON.stringify(value)) } catch {} }

async function requestJoinDecision({ classroomId, userId, decision, token }) {
  const action = decision === 'approve' ? 'approve' : 'reject'
  const response = await fetch(`/api/classrooms/${classroomId}/requests/${userId}/${action}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || 'Unable to update join request')
  }
  return payload
}

function normalizePrivacy(v) { return (v || 'shared').toString().toLowerCase() === 'private' ? 'private' : 'shared' }
function ownerName(c) { return c?.ownerName || c?.owner || 'Unknown Owner' }
function ownerId(c) { return c?.ownerId || '' }
function toDisplayDate(v) { if (!v) return '-'; const d = new Date(v); return Number.isNaN(d.getTime()) ? v : d.toLocaleString() }

function normalizeClassroom(c) {
  if (!c) return null
  return {
    ...c,
    id: c.id,
    name: c.name || 'Untitled Classroom',
    description: c.description || 'No description provided.',
    module: c.module || 'Unknown Module',
    privacy: normalizePrivacy(c.privacy),
    tags: Array.isArray(c.tags) ? c.tags : [],
    ownerName: ownerName(c),
    ownerId: ownerId(c),
    createdDate: c.createdDate || (c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-GB') : '-'),
  }
}

function getClassroomById(id) {
  const created = readArray('createdClassrooms')
  const createdMatch = created.find((c) => c?.id?.toString() === id?.toString())
  if (createdMatch) return { source: 'created', classroom: normalizeClassroom(createdMatch) }
  const mockMatch = (Array.isArray(mockClassrooms) ? mockClassrooms : []).find((c) => c?.id?.toString() === id?.toString())
  if (mockMatch) return { source: 'mock', classroom: normalizeClassroom(mockMatch) }
  return { source: null, classroom: null }
}

function initialMembers(classroom) {
  if (Array.isArray(classroom?.members) && classroom.members.length > 0) {
    return classroom.members.map((m) => ({
      userId: m.userId || m.id || `mem_${Math.random().toString(36).slice(2, 8)}`,
      userName: m.userName || m.name || 'Unknown User',
      role: (m.role || 'member').toLowerCase() === 'owner' ? 'owner' : 'member',
      avatar: m.userAvatar || m.avatar,
      joinedAt: m.joinedAt || new Date().toISOString(),
    }))
  }
  return [{ userId: classroom.ownerId || 'owner', userName: classroom.ownerName || 'Owner', role: 'owner', avatar: undefined, joinedAt: new Date().toISOString() }]
}

function updateCreatedMemberCount(classroomId, memberCount) {
  try {
    const created = readArray('createdClassrooms')
    const next = created.map((item) => item?.id?.toString() === classroomId?.toString() ? { ...item, memberCount, members: memberCount } : item)
    localStorage.setItem('createdClassrooms', JSON.stringify(next))
  } catch {}
}

export function ClassroomDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentUser } = useAuth()

  const [activeTab, setActiveTab] = useState('members')
  const [classroom, setClassroom] = useState(null)
  const [source, setSource] = useState(null)
  const [members, setMembers] = useState([])
  const [joinRequests, setJoinRequests] = useState([])
  const [materials, setMaterials] = useState([])
  const [discussions, setDiscussions] = useState([])
  const [sessions, setSessions] = useState([])
  const [activity, setActivity] = useState([])

  const [discussionInput, setDiscussionInput] = useState('')
  const [discussionError, setDiscussionError] = useState('')
  const [showShareForm, setShowShareForm] = useState(false)
  const [shareValues, setShareValues] = useState({
    title: '',
    type: 'File',
    link: '',
    note: '',
    fileName: '',
    fileData: '',
    fileType: '',
    fileSize: '',
  })
  const [rejectOpenByMaterialId, setRejectOpenByMaterialId] = useState({})
  const [rejectReasonByMaterialId, setRejectReasonByMaterialId] = useState({})
  const [activeVideoSession, setActiveVideoSession] = useState(null)
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [editingSession, setEditingSession] = useState(null)
  const [memberDraft, setMemberDraft] = useState([])
  const [copiedSessionId, setCopiedSessionId] = useState(null)

  useEffect(() => {
    const found = getClassroomById(id)
    setClassroom(found.classroom)
    setSource(found.source)
    if (!found.classroom) return

    const membersMap = readMap(KEYS.members)
    const nextMembers = Array.isArray(membersMap[id]) ? membersMap[id] : initialMembers(found.classroom)
    membersMap[id] = nextMembers
    writeMap(KEYS.members, membersMap)
    setMembers(nextMembers)

    setJoinRequests(getPendingMembershipEntries(id))
    const materialsMap = readMap(KEYS.materials)
    setMaterials(Array.isArray(materialsMap[id]) ? materialsMap[id] : [])
    const discussionsMap = readMap(KEYS.discussions)
    setDiscussions(Array.isArray(discussionsMap[id]) ? discussionsMap[id] : [])
    loadSessions(id)
    const activityMap = readMap(KEYS.activity)
    setActivity(Array.isArray(activityMap[id]) ? activityMap[id] : [])
  }, [id])

  useEffect(() => {
    const refresh = () => {
      setJoinRequests(getPendingMembershipEntries(id))
      const membersMap = readMap(KEYS.members)
      const nextMembers = Array.isArray(membersMap[id]) ? membersMap[id] : members
      setMembers(Array.isArray(nextMembers) ? nextMembers : [])
      loadSessions(id)
    }

    const eventName = getClassroomUpdateEventName()
    window.addEventListener(eventName, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(eventName, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [id, members])

  const isOwner = useMemo(() => {
    if (!classroom) return false
    const n = (currentUser?.fullName || currentUser?.name || '').toLowerCase()
    return (classroom.ownerId && classroom.ownerId === currentUser?.id) || (n && classroom.ownerName.toLowerCase() === n)
  }, [classroom, currentUser])

  const isMember = useMemo(() => isOwner || members.some((m) => m.userId === currentUser?.id), [isOwner, members, currentUser])
  const canVerifyClassroomMaterials = ['tutor', 'admin'].includes((currentUser?.role || '').toLowerCase())
  const memberCount = members.length

  const saveMembers = (next) => {
    const map = readMap(KEYS.members)
    map[id] = next
    writeMap(KEYS.members, map)
    setMembers(next)
    if (source === 'created') updateCreatedMemberCount(id, next.length)
  }
  const saveJoinRequests = (next) => { const map = readMap(KEYS.requests); map[id] = next; writeMap(KEYS.requests, map); setJoinRequests(next) }
  const saveMaterials = (next) => { const map = readMap(KEYS.materials); map[id] = next; writeMap(KEYS.materials, map); setMaterials(next) }
  const saveDiscussions = (next) => { const map = readMap(KEYS.discussions); map[id] = next; writeMap(KEYS.discussions, map); setDiscussions(next) }

  const addActivity = (actorName, action, actorAvatar) => {
    const entry = { id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, actorName: actorName || 'Unknown User', actorAvatar, action, timestamp: new Date().toISOString() }
    const map = readMap(KEYS.activity)
    const next = [entry, ...(Array.isArray(map[id]) ? map[id] : [])]
    map[id] = next
    writeMap(KEYS.activity, map)
    setActivity(next)
  }
  const approveJoinRequest = (requestId) => {
    try {
      const raw = localStorage.getItem('classroomJoinRequests')
      const requests = raw ? JSON.parse(raw) : []
      const request = requests.find((r) => r.id === requestId)

      if (!request) return

      let membersMap = {}
      try {
        const membersRaw = localStorage.getItem('classroomMembersByClassroom')
        if (membersRaw) membersMap = JSON.parse(membersRaw)
      } catch {
        membersMap = {}
      }

      const roomId = classroom.id?.toString()
      const currentMembers = Array.isArray(membersMap[roomId]) ? membersMap[roomId] : []

      membersMap[roomId] = [
        ...currentMembers,
        {
          userId: request.requestedByUserId,
          userName: request.requestedByName,
          role: 'member',
          avatar: request.requestedByAvatar,
          joinedAt: new Date().toISOString(),
        },
      ]

      localStorage.setItem('classroomMembersByClassroom', JSON.stringify(membersMap))

      let joined = []
      try {
        const joinedRaw = localStorage.getItem('joinedClassrooms')
        if (joinedRaw) {
          const parsed = JSON.parse(joinedRaw)
          joined = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        joined = []
      }

      joined.push({
        classroomId: roomId,
        joinedAt: new Date().toISOString(),
      })

      localStorage.setItem('joinedClassrooms', JSON.stringify(joined))

      const updated = requests.map((r) => (
        r.id === requestId ? { ...r, status: 'approved' } : r
      ))
      localStorage.setItem('classroomJoinRequests', JSON.stringify(updated))

      let notifications = []
      try {
        const notificationsRaw = localStorage.getItem('notifications')
        if (notificationsRaw) {
          const parsed = JSON.parse(notificationsRaw)
          notifications = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        notifications = []
      }

      notifications.unshift({
        id: 'notif_' + Date.now(),
        userId: request.requestedByUserId,
        title: 'Join Request Approved ✓',
        message: `Your request to join "${classroom.name}" has been approved!`,
        type: 'join_approved',
        isRead: false,
        link: '/classrooms/' + roomId,
        createdAt: new Date().toISOString(),
      })

      localStorage.setItem('notifications', JSON.stringify(notifications))

      showToast('Request approved!', 'success')
      window.location.reload()
    } catch (err) {
      console.error('Approve failed:', err)
      showToast('Failed to approve request', 'error')
    }
  }

  const rejectJoinRequest = (requestId) => {
    try {
      const raw = localStorage.getItem('classroomJoinRequests')
      const requests = raw ? JSON.parse(raw) : []
      const request = requests.find((r) => r.id === requestId)

      if (!request) return

      const updated = requests.map((r) => (
        r.id === requestId ? { ...r, status: 'rejected' } : r
      ))
      localStorage.setItem('classroomJoinRequests', JSON.stringify(updated))

      let notifications = []
      try {
        const notificationsRaw = localStorage.getItem('notifications')
        if (notificationsRaw) {
          const parsed = JSON.parse(notificationsRaw)
          notifications = Array.isArray(parsed) ? parsed : []
        }
      } catch {
        notifications = []
      }

      notifications.unshift({
        id: 'notif_' + Date.now(),
        userId: request.requestedByUserId,
        title: 'Join Request Rejected',
        message: `Your request to join "${classroom.name}" was not approved.`,
        type: 'join_rejected',
        isRead: false,
        link: '/classrooms',
        createdAt: new Date().toISOString(),
      })

      localStorage.setItem('notifications', JSON.stringify(notifications))

      showToast('Request rejected', 'info')
      window.location.reload()
    } catch (err) {
      console.error('Reject failed:', err)
      showToast('Failed to reject request', 'error')
    }
  }

  const pendingJoinRequests = joinRequests.filter((entry) => entry?.flowType === 'join_request' && entry?.status === 'pending')
  const pendingInvitations = joinRequests.filter((entry) => entry?.flowType === 'invitation' && entry?.status === 'pending')

  const canEditSession = (session) => {
    const currentUserId = currentUser?.id?.toString()
    if (!currentUserId || !session) return false
    if (isOwner) return true
    return session?.scheduledById?.toString() === currentUserId
  }

  const addMembersToClassroom = () => {
    if (!isOwner) return
    if (!Array.isArray(memberDraft) || memberDraft.length === 0) {
      showToast('Select at least one user to add.', 'info')
      return
    }

    const existingIds = new Set(members.map((member) => member?.userId?.toString()).filter(Boolean))
    const additions = memberDraft.filter((member) => {
      const uid = member?.id?.toString()
      return uid && !existingIds.has(uid)
    })

    if (additions.length === 0) {
      showToast('All selected users are already members.', 'info')
      setMemberDraft([])
      return
    }

    const joined = readArray('joinedClassrooms')
    const calendarEvents = readArray('calendarEvents')
    const notifications = readArray('notifications')

    const nextMembers = [
      ...members,
      ...additions.map((item) => ({
        userId: item.id,
        userName: item.name,
        role: 'member',
        avatar: item.avatar,
        joinedAt: new Date().toISOString(),
      })),
    ]

    const nextJoined = [...joined]
    const nextCalendar = [...calendarEvents]
    const nextNotifications = [...notifications]

    additions.forEach((item) => {
      const uid = item.id?.toString()
      if (!uid) return

      const hasJoined = nextJoined.some((entry) => (
        entry?.classroomId?.toString() === id?.toString() &&
        entry?.userId?.toString() === uid
      ))
      if (!hasJoined) {
        nextJoined.push({
          classroomId: id,
          userId: uid,
          joinedAt: new Date().toISOString(),
        })
      }

      nextCalendar.unshift({
        id: Date.now().toString() + uid,
        userId: uid,
        title: `Joined: ${classroom?.name || 'Classroom'}`,
        category: 'Classroom Session',
        date: new Date().toLocaleDateString('en-GB'),
        startTime: null,
        endTime: null,
        description: `You were added to '${classroom?.name || 'Classroom'}' for ${classroom?.module || 'your module'}.`,
        status: 'upcoming',
        isCompleted: false,
        relatedClassroomId: id,
        createdAt: new Date().toISOString(),
      })

      nextNotifications.unshift({
        id: Date.now().toString() + uid + Math.random().toString(36).slice(2),
        userId: uid,
        title: 'Added to Classroom',
        message: `${currentUser?.fullName || currentUser?.name || 'Owner'} added you to '${classroom?.name || 'a classroom'}'.`,
        type: 'classroom',
        isRead: false,
        link: `/classrooms/${id}`,
        createdAt: new Date().toISOString(),
      })
    })

    try { localStorage.setItem('joinedClassrooms', JSON.stringify(nextJoined)) } catch {}
    try { localStorage.setItem('calendarEvents', JSON.stringify(nextCalendar)) } catch {}
    try { localStorage.setItem('notifications', JSON.stringify(nextNotifications)) } catch {}

    saveMembers(nextMembers)
    addActivity(currentUser?.fullName || currentUser?.name, `added ${additions.length} member${additions.length > 1 ? 's' : ''} to the classroom`, currentUser?.avatar)
    setMemberDraft([])
    showToast(`${additions.length} member${additions.length > 1 ? 's' : ''} added successfully.`, 'success')
  }

  const postDiscussion = () => {
    if (!discussionInput.trim()) {
      setDiscussionError('Please enter a message before posting')
      return
    }

    const post = {
      id: `post_${Date.now()}`,
      userId: currentUser?.id || 'unknown',
      userName: currentUser?.fullName || currentUser?.name || 'Unknown User',
      userAvatar: currentUser?.avatar,
      message: discussionInput.trim(),
      timestamp: new Date().toISOString(),
    }

    const next = [post, ...discussions]
    saveDiscussions(next)
    setDiscussionInput('')
    setDiscussionError('')
    addActivity(post.userName, 'posted in discussions', post.userAvatar)
  }

  const findClassroomTutorIds = () => {
    const users = getRegisteredUsers()
    const ownerNameLower = (classroom?.ownerName || '').toLowerCase()
    const ownerId = classroom?.ownerId?.toString()
    const matchedByOwner = users.filter((user) => {
      const role = (user.role || '').toLowerCase()
      if (role !== 'tutor') return false
      if (ownerId && user.id?.toString() === ownerId) return true
      return (user.fullName || user.name || '').toLowerCase() === ownerNameLower
    })

    const memberIds = members.map((member) => member?.userId?.toString()).filter(Boolean)
    const matchedByMembers = users.filter((user) => {
      const role = (user.role || '').toLowerCase()
      if (role !== 'tutor') return false
      return memberIds.includes(user.id?.toString())
    })

    return [...new Set([...matchedByOwner, ...matchedByMembers].map((user) => user.id).filter(Boolean))]
  }

  const toFileSizeLabel = (size) => {
    if (!size) return '0 KB'
    if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`
    return `${Math.max(1, Math.round(size / 1024))} KB`
  }

  const shareMaterial = async () => {
    const title = shareValues.title.trim()
    if (!title) return showToast('Please provide a material title.', 'error')
    if (shareValues.type === 'File' && !shareValues.fileName.trim()) return showToast('Please upload a file.', 'error')
    if (shareValues.type === 'Link' && !shareValues.link.trim()) return showToast('Please provide a link.', 'error')
    if (shareValues.type === 'Note' && !shareValues.note.trim()) return showToast('Please add note content.', 'error')

    const uploaderRole = (currentUser?.role || 'student').toLowerCase()
    const requiresVerification = uploaderRole === 'student'
    const status = requiresVerification ? 'Pending Verification' : 'Verified'

    const item = {
      id: `cmat_${Date.now()}`,
      title,
      type: shareValues.type,
      link: shareValues.link.trim(),
      note: shareValues.note.trim(),
      fileName: shareValues.fileName.trim(),
      fileData: shareValues.fileData || '',
      fileType: shareValues.fileType || '',
      fileSize: shareValues.fileSize || '',
      sharedBy: currentUser?.fullName || currentUser?.name || 'Unknown User',
      sharedById: currentUser?.id || null,
      sharedByRole: uploaderRole,
      sharedByAvatar: currentUser?.avatar,
      sharedDate: new Date().toLocaleDateString('en-GB'),
      timestamp: new Date().toISOString(),
      status,
      rejectionReason: '',
      verifiedBy: requiresVerification ? '' : currentUser?.fullName || currentUser?.name || 'Tutor',
      verifiedDate: requiresVerification ? '' : new Date().toLocaleDateString('en-GB'),
      classroomId: id,
      shareToLibraryEligible: true,
    }

    const next = [item, ...materials]
    saveMaterials(next)
    setShareValues({
      title: '',
      type: 'File',
      link: '',
      note: '',
      fileName: '',
      fileData: '',
      fileType: '',
      fileSize: '',
    })
    setShowShareForm(false)
    addActivity(item.sharedBy, requiresVerification ? 'uploaded material for tutor verification' : 'shared verified material', item.sharedByAvatar)

    if (requiresVerification) {
      const tutorIds = findClassroomTutorIds()
      if (tutorIds.length > 0) {
        tutorIds.forEach((tutorId) => {
          addNotification(
            tutorId,
            'Student Uploaded Material',
            `${item.sharedBy} shared '${item.title}' in your classroom '${classroom?.name || 'Classroom'}'`,
            'material',
            `/classrooms/${id}`,
            'Upload',
          )
        })
      }
    }

    showToast(requiresVerification ? 'Material uploaded and sent for tutor verification.' : 'Material shared successfully!', 'success')
  }

  const updateClassroomMaterial = (materialId, patch) => {
    const next = materials.map((item) => (item.id === materialId ? { ...item, ...patch } : item))
    saveMaterials(next)
    return next.find((item) => item.id === materialId)
  }

  const verifyClassroomMaterial = (materialId) => {
    if (!canVerifyClassroomMaterials) {
      showToast('You do not have permission to verify materials', 'error')
      return
    }
    const updated = updateClassroomMaterial(materialId, {
      status: 'Verified',
      rejectionReason: '',
      verifiedBy: currentUser?.fullName || currentUser?.name || 'Tutor',
      verifiedDate: new Date().toLocaleDateString('en-GB'),
    })
    if (updated) {
      if (updated?.sharedById) {
        addNotification(
          updated.sharedById,
          'Material Verified ✓',
          `Your material '${updated.title}' has been verified and is now trusted by students.`,
          'verified',
          `/classrooms/${id}`,
        )
      }
      addActivity(currentUser?.fullName || currentUser?.name, `verified "${updated.title}"`, currentUser?.avatar)
    }
    showToast('Material verified successfully!', 'success')
  }

  const rejectClassroomMaterial = (materialId) => {
    if (!canVerifyClassroomMaterials) {
      showToast('You do not have permission to verify materials', 'error')
      return
    }
    const reason = (rejectReasonByMaterialId[materialId] || '').trim()
    if (reason.length < 10) {
      showToast('Please provide a rejection reason (minimum 10 characters).', 'error')
      return
    }
    const updated = updateClassroomMaterial(materialId, {
      status: 'Rejected',
      rejectionReason: reason,
      verifiedBy: currentUser?.fullName || currentUser?.name || 'Tutor',
      verifiedDate: new Date().toLocaleDateString('en-GB'),
    })
    if (updated) {
      if (updated?.sharedById) {
        addNotification(
          updated.sharedById,
          'Material Rejected',
          `Your material '${updated.title}' was rejected. Please review and re-upload.`,
          'rejected',
          `/classrooms/${id}`,
        )
      }
      addActivity(currentUser?.fullName || currentUser?.name, `rejected "${updated.title}"`, currentUser?.avatar)
    }
    setRejectOpenByMaterialId((prev) => ({ ...prev, [materialId]: false }))
    showToast('Material rejected.', 'info')
  }

  const downloadClassroomMaterial = (item) => {
    if (!isMember) {
      showToast('Only classroom members can download session materials.', 'error')
      return
    }

    if (item.type === 'Link' && item.link) {
      window.open(item.link, '_blank', 'noopener,noreferrer')
      return
    }

    const nextCount = (Number(item.downloadCount) || 0) + 1
    updateClassroomMaterial(item.id, { downloadCount: nextCount })

    const content = [
      'StepUp Academic Platform',
      '========================',
      `Title: ${item?.title || '-'}`,
      `Classroom: ${classroom?.name || '-'}`,
      `Module: ${classroom?.module || '-'}`,
      `Type: ${item?.type || '-'}`,
      `Shared By: ${item?.sharedBy || '-'}`,
      `Shared Date: ${item?.sharedDate || '-'}`,
      `Download Count: ${nextCount}`,
      '========================',
      `This is a placeholder for: ${item?.fileName || item?.title || 'classroom-material.txt'}`,
      '',
      item?.note || '',
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = item.fileName || `${item.title || 'classroom-material'}.txt`
    document.body.appendChild(anchor)
    anchor.click()
    document.body.removeChild(anchor)
    URL.revokeObjectURL(url)

    showToast(`Downloading ${anchor.download}...`, 'info')
  }

  const shareClassroomMaterialToLibrary = (item) => {
    if (!item.shareToLibraryEligible) return
    if ((item.sharedById || '').toString() !== (currentUser?.id || '').toString()) {
      showToast('Only the uploader can share this material to the library.', 'error')
      return
    }
    const existingRaw = localStorage.getItem('uploadedMaterials')
    const existing = (() => {
      try {
        const parsed = JSON.parse(existingRaw || '[]')
        return Array.isArray(parsed) ? parsed : []
      } catch {
        return []
      }
    })()
    const duplicate = existing.some((m) => m.sourceClassroomMaterialId === item.id)
    if (duplicate) {
      showToast('This material is already shared to the library.', 'info')
      return
    }
    const newLibraryItem = {
      id: `mat_${Date.now()}`,
      title: item.title,
      description: item.note || `Shared from classroom ${classroom?.name || ''}`.trim(),
      module: classroom?.module || 'Unknown Module',
      year: 'Year 1',
      topic: classroom?.name || 'Classroom Material',
      contentType: item.type === 'Link' ? 'Notes' : item.type === 'Note' ? 'Summaries' : 'Notes',
      fileName: item.fileName || `${item.title}.txt`,
      fileSize: item.fileSize || '-',
      uploadedBy: item.sharedBy,
      uploaderId: item.sharedById || currentUser?.id || null,
      uploaderRole: item.sharedByRole || (currentUser?.role || 'student'),
      status: item.status === 'Verified' ? 'Verified' : 'Pending Verification',
      uploadDate: new Date().toLocaleDateString('en-GB'),
      version: 1,
      downloadCount: 0,
      versions: [
        {
          versionNumber: 1,
          fileName: item.fileName || `${item.title}.txt`,
          fileSize: item.fileSize || '-',
          changelog: 'Shared from classroom',
          uploadedBy: item.sharedBy,
          uploadDate: new Date().toLocaleDateString('en-GB'),
        },
      ],
      sourceClassroomId: id,
      sourceClassroomMaterialId: item.id,
    }
    localStorage.setItem('uploadedMaterials', JSON.stringify([newLibraryItem, ...existing]))

    if ((currentUser?.role || '').toLowerCase() === 'tutor') {
      const students = getRegisteredUsers().filter((user) => (user?.role || '').toLowerCase() === 'student' && user?.id)
      const studentIds = students.map((user) => user.id)
      const tutorName = currentUser?.fullName || currentUser?.name || 'Tutor'
      addNotificationToUsers(
        studentIds,
        'New Material from Tutor',
        `${tutorName} uploaded '${newLibraryItem.title}' for ${newLibraryItem.module}. Check it out in the library.`,
        'material',
        `/library/${newLibraryItem.id}`,
      )
    }

    showToast('Material shared to the global library.', 'success')
  }

  const loadSessions = (targetClassroomId = id) => {
    try {
      const raw = localStorage.getItem('classroomSessions')
      if (!raw) {
        setSessions([])
        return
      }

      const allSessions = JSON.parse(raw)
      const classroomSessions = (Array.isArray(allSessions) ? allSessions : []).filter((session) => {
        const sessionClassroomId = session.classroomId?.toString()
        return sessionClassroomId === targetClassroomId?.toString()
      })

      classroomSessions.sort((a, b) => {
        const dateA = new Date(`${a.date} ${a.startTime || a.time || ''}`)
        const dateB = new Date(`${b.date} ${b.startTime || b.time || ''}`)
        return dateA - dateB
      })

      setSessions(classroomSessions)
    } catch (err) {
      console.error('Error loading sessions:', err)
      setSessions([])
    }
  }

  const handleSessionCreated = () => {
    try {
      const raw = localStorage.getItem('classroomSessions')
      if (raw) {
        const parsed = JSON.parse(raw)
        const all = Array.isArray(parsed) ? parsed : []
        const roomId = classroom?.id || classroom?._id
        const roomSessions = all.filter((s) => s.classroomId?.toString() === roomId?.toString())
        setSessions(roomSessions)
      }
    } catch {
      setSessions([])
    }
    setEditingSession(null)
  }

  const openCreateSessionModal = () => {
    setEditingSession(null)
    setIsScheduleModalOpen(true)
  }

  const openEditSessionModal = (session) => {
    setEditingSession(session)
    setIsScheduleModalOpen(true)
  }

  const handleDeleteSession = (sessionId) => {
    if (!isOwner) return
    if (!window.confirm('Are you sure you want to delete this session?')) return
    try {
      const raw = localStorage.getItem('classroomSessions')
      const parsed = raw ? JSON.parse(raw) : []
      const list = Array.isArray(parsed) ? parsed : []
      const next = list.filter((session) => session.id?.toString() !== sessionId?.toString())
      localStorage.setItem('classroomSessions', JSON.stringify(next))
      const roomId = classroom?.id || classroom?._id
      setSessions(next.filter((s) => s.classroomId?.toString() === roomId?.toString()))
      showToast('Session deleted successfully', 'success')
    } catch {
      showToast('Failed to delete session', 'error')
    }
  }

  const copyMeetingLink = async (sessionId, link) => {
    try {
      await navigator.clipboard.writeText(link)
      setCopiedSessionId(sessionId)
      setTimeout(() => setCopiedSessionId(null), 2000)
    } catch {
      showToast('Unable to copy meeting link', 'error')
    }
  }

  const tabs = [
    { id: 'members', label: `Members (${memberCount})`, icon: Users },
    { id: 'materials', label: 'Materials', icon: FileText },
    { id: 'discussions', label: 'Discussions', icon: MessageSquare },
    { id: 'sessions', label: 'Sessions', icon: Calendar },
    { id: 'activity', label: 'Activity', icon: Activity },
  ]

  if (!classroom) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/classrooms')}>Back to Classrooms</Button>
        <div className="text-center py-20">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Classroom Not Found</h1>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" leftIcon={<ArrowLeft className="h-4 w-4" />} onClick={() => navigate('/classrooms')}>Back to Classrooms</Button>

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{classroom.module}</Badge>
            {classroom.privacy === 'private' ? (
              <Badge variant="warning" className="inline-flex items-center gap-1"><Lock className="h-3 w-3" />Private</Badge>
            ) : (
              <Badge variant="info" className="inline-flex items-center gap-1"><Unlock className="h-3 w-3" />Shared</Badge>
            )}
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white font-display">{classroom.name}</h1>
          <p className="text-gray-600 dark:text-gray-400">{classroom.description}</p>
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
            <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" />{classroom.createdDate}</span>
            <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{memberCount} members</span>
          </div>
          <div className="flex items-center gap-2"><Avatar name={classroom.ownerName} size="sm" /><span className="text-sm font-medium text-gray-900 dark:text-white">{classroom.ownerName}</span></div>
        </div>

        {classroom.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {classroom.tags.map((tag, idx) => (
              <span key={`${tag}-${idx}`} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"><Tag className="h-3 w-3" />#{(tag || '').replace(/^#+/, '')}</span>
            ))}
          </div>
        )}
      </div>
      <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
        <div className="flex gap-6 min-w-max">
          {tabs.map((tab) => {
            const Icon = tab.icon
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`py-3 border-b-2 inline-flex items-center gap-2 text-sm font-medium ${activeTab === tab.id ? 'border-primary-600 text-primary-600 dark:text-primary-400' : 'border-transparent text-gray-500 dark:text-gray-400'}`}>
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
          {activeTab === 'members' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...members].sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : 0)).map((member) => (
                  <div key={member.userId} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar name={member.userName} src={member.avatar} size="sm" />
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{member.userName}</p>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${member.role === 'owner' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                          {member.role === 'owner' && <Crown className="h-3 w-3" />}
                          {member.role === 'owner' ? 'Owner' : 'Member'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {isOwner && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Add Members</h3>
                  <UserParticipantSelector
                    label="Search users to add"
                    participants={memberDraft}
                    onChange={setMemberDraft}
                  />
                  <div className="flex justify-end mt-3">
                    <Button onClick={addMembersToClassroom}>Add Selected Members</Button>
                  </div>
                </div>
              )}

              {isOwner && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 mb-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">Pending Join Requests</h3>
                  {(() => {
                    let requests = []
                    try {
                      const raw = localStorage.getItem('classroomJoinRequests')
                      if (raw) {
                        const parsed = JSON.parse(raw)
                        requests = (Array.isArray(parsed) ? parsed : []).filter((r) => (
                          r.classroomId?.toString() === classroom.id?.toString() &&
                          r.status === 'pending'
                        ))
                      }
                    } catch {
                      requests = []
                    }

                    if (requests.length === 0) {
                      return <p className="text-sm text-gray-500 dark:text-gray-400">No pending join requests</p>
                    }

                    return (
                      <div className="space-y-3">
                        {requests.map((request) => (
                          <div key={request.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-3 flex items-center justify-between gap-3">
                            <div>
                              <p className="font-medium text-gray-900 dark:text-white">{request.requestedByName}</p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Requested on {request.requestedDate || '-'}</p>
                            </div>
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => approveJoinRequest(request.id)}>Approve</Button>
                              <Button size="sm" variant="secondary" onClick={() => rejectJoinRequest(request.id)}>Reject</Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                  })()}

                  <div className="mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Outstanding Invitations</h4>
                    {pendingInvitations.length === 0 ? (
                      <p className="text-sm text-gray-500 dark:text-gray-400">No pending invitations</p>
                    ) : (
                      <div className="space-y-2">
                        {pendingInvitations.map((entry) => (
                          <div key={entry.id} className="text-sm text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
                            {entry.userName} (invited, waiting response)
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'materials' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Materials</h3>
                {isMember && <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setShowShareForm((prev) => !prev)}>Share Material</Button>}
              </div>

              {!isMember ? (
                <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                  <BookOpen className="h-10 w-10 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400">Only classroom members can view session materials.</p>
                </div>
              ) : (
                <>
              {showShareForm && isMember && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4 space-y-3">
                  <input type="text" placeholder="Title" value={shareValues.title} onChange={(e) => setShareValues((prev) => ({ ...prev, title: e.target.value }))} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm" />
                  <select value={shareValues.type} onChange={(e) => setShareValues((prev) => ({ ...prev, type: e.target.value }))} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm">
                    <option>File</option><option>Note</option><option>Link</option>
                  </select>

                  {shareValues.type === 'File' && (
                    <input
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file) {
                          setShareValues((prev) => ({ ...prev, fileName: '', fileData: '', fileType: '', fileSize: '' }))
                          return
                        }
                        const reader = new FileReader()
                        reader.onload = () => {
                          setShareValues((prev) => ({
                            ...prev,
                            fileName: file.name,
                            fileData: typeof reader.result === 'string' ? reader.result : '',
                            fileType: file.type || '',
                            fileSize: toFileSizeLabel(file.size),
                          }))
                        }
                        reader.readAsDataURL(file)
                      }}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm"
                    />
                  )}
                  {shareValues.type === 'Link' && <input type="url" placeholder="https://..." value={shareValues.link} onChange={(e) => setShareValues((prev) => ({ ...prev, link: e.target.value }))} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm" />}
                  {shareValues.type === 'Note' && <textarea rows={3} placeholder="Write note content" value={shareValues.note} onChange={(e) => setShareValues((prev) => ({ ...prev, note: e.target.value }))} className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none" />}

                  <div className="flex gap-2 justify-end">
                    <Button size="sm" variant="secondary" onClick={() => setShowShareForm(false)}>Cancel</Button>
                    <Button size="sm" leftIcon={<Upload className="h-4 w-4" />} onClick={shareMaterial}>Share</Button>
                  </div>
                </div>
              )}

              <div className="space-y-3">
                {materials.length === 0 ? (
                  <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-700"><BookOpen className="h-10 w-10 text-gray-400 mx-auto mb-3" /><p className="text-gray-500 dark:text-gray-400">No materials shared yet.</p></div>
                ) : materials.map((item) => (
                  <div key={item.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className="font-semibold text-gray-900 dark:text-white">{item.title}</h4>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{item.type}</Badge>
                        <Badge variant={item.status === 'Verified' ? 'success' : item.status === 'Rejected' ? 'danger' : 'warning'}>
                          {item.status || 'Verified'}
                        </Badge>
                      </div>
                    </div>
                    {item.type === 'Link' && item.link && <a href={item.link} target="_blank" rel="noreferrer" className="text-sm text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 mt-2"><LinkIcon className="h-4 w-4" />{item.link}</a>}
                    {item.type === 'Note' && item.note && <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{item.note}</p>}
                    {item.type === 'File' && item.fileName && <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">{item.fileName} {item.fileSize ? `(${item.fileSize})` : ''}</p>}
                    {item.rejectionReason && item.status === 'Rejected' && (
                      <p className="text-sm text-red-600 dark:text-red-400 mt-2">Reason: {item.rejectionReason}</p>
                    )}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Shared by {item.sharedBy} on {item.sharedDate}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      {item.type === 'Link' && item.link ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => window.open(item.link, '_blank', 'noopener,noreferrer')}
                        >
                          Open Link
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => downloadClassroomMaterial(item)}
                        >
                          Download
                        </Button>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-400">
                        <Download className="h-3.5 w-3.5" />
                        {Number(item.downloadCount) || 0}
                      </span>
                      {item.shareToLibraryEligible && item.sharedById?.toString() === currentUser?.id?.toString() && (
                        <Button size="sm" onClick={() => shareClassroomMaterialToLibrary(item)}>
                          Share To Library
                        </Button>
                      )}
                      {(item.status === 'Pending Verification') && canVerifyClassroomMaterials && (
                        <>
                          <Button size="sm" variant="success" onClick={() => verifyClassroomMaterial(item.id)}>
                            Verify
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => setRejectOpenByMaterialId((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}>
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                    {rejectOpenByMaterialId[item.id] && canVerifyClassroomMaterials && (
                      <div className="mt-3 space-y-2">
                        <textarea
                          rows={2}
                          value={rejectReasonByMaterialId[item.id] || ''}
                          onChange={(e) => setRejectReasonByMaterialId((prev) => ({ ...prev, [item.id]: e.target.value }))}
                          placeholder="Add rejection reason (minimum 10 characters)"
                          className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-sm resize-none"
                        />
                        <Button size="sm" variant="danger" onClick={() => rejectClassroomMaterial(item.id)}>
                          Confirm Rejection
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
                </>
              )}
            </div>
          )}
          {activeTab === 'discussions' && (
            <div className="space-y-4">
              {isMember && (
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                  <textarea rows={3} value={discussionInput} onChange={(e) => { setDiscussionInput(e.target.value); setDiscussionError('') }} placeholder="Post a message..." className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm resize-none" />
                  {discussionError && <p className="text-sm text-red-600 dark:text-red-400 mt-1">{discussionError}</p>}
                  <div className="flex justify-end mt-3"><Button size="sm" onClick={postDiscussion}>Post</Button></div>
                </div>
              )}

              <div className="space-y-3">
                {discussions.length === 0 ? (
                  <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-700"><MessageSquare className="h-10 w-10 text-gray-400 mx-auto mb-3" /><p className="text-gray-500 dark:text-gray-400">No discussions yet.</p></div>
                ) : discussions.map((post) => (
                  <div key={post.id} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                    <div className="flex items-start gap-3">
                      <Avatar name={post.userName} src={post.userAvatar} size="sm" />
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white">{post.userName}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{post.message}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{toDisplayDate(post.timestamp)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'sessions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Scheduled Sessions</h3>
                {isMember && (
                  <button
                    onClick={() => {
                      openCreateSessionModal()
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                  >
                    <Calendar className="h-4 w-4" />
                    Schedule Session
                  </button>
                )}
              </div>

              {sessions.length > 0 ? (
                <div className="space-y-4">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6"
                    >
                      <div className="mb-4">
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{session.title}</h4>
                        {session.description && <p className="text-gray-600 dark:text-gray-400 text-sm">{session.description}</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-4 mb-4 text-sm text-gray-600 dark:text-gray-300">
                        <span className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-blue-500" />
                          {new Date(session.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <span className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-blue-500" />
                          {session.startTime || session.time || '-'} to {session.endTime || '-'}
                        </span>
                        <span className="flex items-center gap-2">
                          <User className="h-4 w-4 text-blue-500" />
                          {session.scheduledBy}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => window.open(session.meetingLink, '_blank', 'noopener,noreferrer')}
                          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
                        >
                          <Video className="h-4 w-4" />
                          Join Session
                        </button>

                        {canEditSession(session) && (
                          <button
                            onClick={() => openEditSessionModal(session)}
                            className="flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-medium transition-colors"
                          >
                            <Edit2 className="h-4 w-4" />
                            Edit Session
                          </button>
                        )}

                        {isOwner && (
                          <>
                            <button
                              onClick={() => handleDeleteSession(session.id)}
                              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete Session
                            </button>

                            {session.meetingLink && (
                            <button
                              onClick={() => copyMeetingLink(session.id, session.meetingLink)}
                              className="flex items-center gap-2 px-3 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg text-sm transition-colors"
                            >
                              {copiedSessionId === session.id ? (
                                <>
                                  <Check className="h-4 w-4 text-green-400" />
                                  <span className="text-green-400">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-4 w-4" />
                                  Copy Link
                                </>
                              )}
                            </button>
                            )}
                          </>
                        )}
                      </div>

                      {session.meetingLink && (
                        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                          <p className="text-xs text-gray-500 mb-1">External Meeting Link:</p>
                          <a
                            href={session.meetingLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 truncate block"
                          >
                            {session.meetingLink}
                          </a>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-16 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                  <Calendar className="h-12 w-12 text-gray-500 dark:text-gray-600 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-700 dark:text-gray-300 mb-2">No upcoming sessions</h3>
                  <p className="text-gray-500 dark:text-gray-400 mb-6">Schedule a study session for this classroom.</p>
                  {isMember && (
                    <button
                      onClick={() => {
                        openCreateSessionModal()
                      }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                    >
                      Schedule Session
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-3">
              {activity.length === 0 ? (
                <div className="text-center py-10 bg-gray-50 dark:bg-gray-800/40 rounded-xl border border-dashed border-gray-200 dark:border-gray-700"><Activity className="h-10 w-10 text-gray-400 mx-auto mb-3" /><p className="text-gray-500 dark:text-gray-400">No activity yet.</p></div>
              ) : activity.map((entry) => (
                <motion.div key={entry.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
                  <div className="flex items-center gap-3">
                    <Avatar name={entry.actorName} src={entry.actorAvatar} size="sm" />
                    <div>
                      <p className="text-sm text-gray-900 dark:text-white"><span className="font-semibold">{entry.actorName}</span> {entry.action}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{toDisplayDate(entry.timestamp)}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {activeVideoSession && (
        <VideoCall
          session={activeVideoSession}
          userName={currentUser?.fullName || currentUser?.name || 'Student'}
          onClose={() => setActiveVideoSession(null)}
        />
      )}

      <ScheduleSessionModal
        isOpen={isScheduleModalOpen}
        onClose={() => {
          setIsScheduleModalOpen(false)
          setEditingSession(null)
        }}
        onSuccess={handleSessionCreated}
        classroomId={classroom?.id || classroom?._id}
        currentUser={currentUser}
        initialSession={editingSession}
      />
    </div>
  )
}

