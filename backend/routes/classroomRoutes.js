const express = require('express');
const router = express.Router();
const {
  createClassroom,
  getSharedClassrooms,
  getUserClassrooms,
  getClassroomById,
  updateClassroom,
  deleteClassroom,
  inviteMember,
  joinClassroom,
  acceptInvitation,
  rejectInvitation,
  approveRequest,
  rejectRequest,
  removeMember,
  getMembers,
  shareMaterial,
  getClassroomMaterials,
  deleteClassroomMaterial,
  classroomMaterialUpload,
  postDiscussion,
  getDiscussions,
  deleteDiscussion,
  scheduleSession,
  getSessions,
  cancelSession,
  pinMaterial,
  unpinMaterial
} = require('../controllers/classroomController');
const { protect } = require('../middleware/authMiddleware');

// ============= CLASSROOM CRUD =============

router.post('/', protect, createClassroom);
router.get('/', protect, getSharedClassrooms); // Get shared classrooms
router.get('/my', protect, getUserClassrooms);
router.get('/:id', protect, getClassroomById);
router.put('/:id', protect, updateClassroom);
router.delete('/:id', protect, deleteClassroom);

// ============= CLASSROOM MEMBERS =============

router.post('/:id/invite', protect, inviteMember);
router.post('/:id/join', protect, joinClassroom);
router.put('/:id/invitations/accept', protect, acceptInvitation);
router.put('/:id/invitations/reject', protect, rejectInvitation);
router.put('/:id/requests/:userId/approve', protect, approveRequest);
router.put('/:id/requests/:userId/reject', protect, rejectRequest);
router.delete('/:id/members/:userId', protect, removeMember);
router.get('/:id/members', protect, getMembers);

// ============= CLASSROOM MATERIALS =============

router.post(
  '/:id/materials',
  protect,
  classroomMaterialUpload.single('file'),
  shareMaterial
);
router.get('/:id/materials', protect, getClassroomMaterials);
router.delete('/:id/materials/:materialId', protect, deleteClassroomMaterial);

// ============= CLASSROOM DISCUSSIONS =============

router.post('/:id/discussions', protect, postDiscussion);
router.get('/:id/discussions', protect, getDiscussions);
router.delete('/:id/discussions/:discussionId', protect, deleteDiscussion);

// ============= CLASSROOM SESSIONS =============

router.post('/:id/sessions', protect, scheduleSession);
router.get('/:id/sessions', protect, getSessions);
router.delete('/:id/sessions/:sessionId', protect, cancelSession);

// ============= PINNED RESOURCES =============

router.put('/:id/pin/:materialId', protect, pinMaterial);
router.put('/:id/unpin/:materialId', protect, unpinMaterial);

module.exports = router;
