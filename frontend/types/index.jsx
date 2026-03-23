/**
 * User Roles
 * @typedef {'student' | 'tutor' | 'representative' | 'admin'} UserRole
 */

/**
 * User object representing a platform user
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {UserRole} role
 * @property {string} [avatar]
 * @property {number} trustScore
 * @property {boolean} isVerified
 * @property {string} [university]
 * @property {string} [faculty]
 * @property {number} [year]
 * @property {string} [bio]
 */

/**
 * Material Status types
 * @typedef {'pending' | 'verified' | 'rejected' | 'flagged' | 'under-review'} MaterialStatus
 */

/**
 * Content Type for materials
 * @typedef {'notes' | 'past-papers' | 'recordings' | 'summaries'} ContentType
 */

/**
 * Material object for academic resources
 * @typedef {Object} Material
 * @property {string} id
 * @property {string} title
 * @property {string} description
 * @property {string} module
 * @property {string} year
 * @property {string} topic
 * @property {ContentType} contentType
 * @property {string} fileUrl
 * @property {string} fileSize
 * @property {string} fileType
 * @property {User} uploadedBy
 * @property {string} uploadedAt
 * @property {MaterialStatus} status
 * @property {User} [verifiedBy]
 * @property {string} [verifiedAt]
 * @property {number} downloadCount
 * @property {number} rating
 * @property {number} ratingCount
 * @property {string[]} tags
 * @property {number} currentVersion
 * @property {boolean} isFlagged
 * @property {number} flagCount
 */

/**
 * Material version history entry
 * @typedef {Object} MaterialVersion
 * @property {string} id
 * @property {string} materialId
 * @property {number} version
 * @property {string} uploadedAt
 * @property {User} uploadedBy
 * @property {string} changelog
 * @property {string} fileUrl
 * @property {string} fileSize
 */

/**
 * Report reason types
 * @typedef {'incorrect' | 'inappropriate' | 'duplicate' | 'copyright' | 'other'} ReportReason
 */

/**
 * Report status types
 * @typedef {'pending' | 'resolved' | 'dismissed'} ReportStatus
 */

/**
 * Report object for flagged content
 * @typedef {Object} Report
 * @property {string} id
 * @property {string} materialId
 * @property {string} materialTitle
 * @property {User} reportedBy
 * @property {ReportReason} reason
 * @property {string} description
 * @property {string} createdAt
 * @property {ReportStatus} status
 */

/**
 * Notification type
 * @typedef {'verification_update' | 'material_update' | 'report_resolved' | 'new_version'} NotificationType
 */

/**
 * Notification object
 * @typedef {Object} Notification
 * @property {string} id
 * @property {string} userId
 * @property {NotificationType} type
 * @property {string} title
 * @property {string} message
 * @property {boolean} isRead
 * @property {string} createdAt
 * @property {string} [materialId]
 */

/**
 * Module object representing a course
 * @typedef {Object} Module
 * @property {string} id
 * @property {string} name
 * @property {string} code
 * @property {string} year
 * @property {string} description
 */

/**
 * Classroom privacy type
 * @typedef {'private' | 'shared'} ClassroomPrivacy
 */

/**
 * Classroom tag type
 * @typedef {'group-project' | 'revision' | 'peer-tutoring' | 'study-group'} ClassroomTag
 */

/**
 * Classroom object for collaborative spaces
 * @typedef {Object} Classroom
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {string} module
 * @property {ClassroomPrivacy} privacy
 * @property {ClassroomTag[]} tags
 * @property {string} ownerId
 * @property {string} ownerName
 * @property {number} memberCount
 * @property {ClassroomMember[]} members
 * @property {string} createdAt
 * @property {boolean} isActive
 * @property {JoinRequest[]} joinRequests
 */

/**
 * Classroom member object
 * @typedef {Object} ClassroomMember
 * @property {string} userId
 * @property {string} userName
 * @property {string} [userAvatar]
 * @property {'owner' | 'member'} role
 * @property {string} joinedAt
 */

/**
 * Join request for classroom
 * @typedef {Object} JoinRequest
 * @property {string} id
 * @property {string} userId
 * @property {string} userName
 * @property {string} [userAvatar]
 * @property {'pending' | 'approved' | 'rejected'} status
 * @property {string} createdAt
 */

/**
 * Session status type
 * @typedef {'scheduled' | 'completed' | 'cancelled'} SessionStatus
 */

/**
 * Session object for tutoring sessions
 * @typedef {Object} Session
 * @property {string} id
 * @property {string} tutorId
 * @property {string} tutorName
 * @property {string} [tutorAvatar]
 * @property {string} title
 * @property {string} description
 * @property {string} date
 * @property {string} time
 * @property {number} duration - in minutes
 * @property {number} maxStudents
 * @property {string[]} enrolledStudents - userIds
 * @property {number} price - 0 for free
 * @property {SessionStatus} status
 * @property {string} module
 * @property {string} [classroomId]
 */

/**
 * Payment object
 * @typedef {Object} Payment
 * @property {string} id
 * @property {string} studentId
 * @property {string} tutorId
 * @property {string} sessionId
 * @property {number} amount
 * @property {'pending' | 'completed' | 'refunded'} status
 * @property {string} createdAt
 */

export {}
