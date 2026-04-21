const Classroom = require('../models/Classroom');
const ClassroomMember = require('../models/ClassroomMember');
const ClassroomMaterial = require('../models/ClassroomMaterial');
const ClassroomDiscussion = require('../models/ClassroomDiscussion');
const { buildModerationResult } = require('../utils/contentModeration');
const { createNotification } = require('./notificationController');
const ClassroomSession = require('../models/ClassroomSession');
const CalendarEvent = require('../models/CalendarEvent');
const Notification = require('../models/Notification');
const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ============= CLASSROOM CRUD =============

/**
 * @desc    Create a new classroom
 * @route   POST /api/classrooms
 * @access  Private
 */
exports.createClassroom = async (req, res, next) => {
  try {
    const { name, description, module, privacy, tags } = req.body;

    // Validate required fields
    if (!name || !module) {
      return res.status(400).json({
        success: false,
        message: 'Please provide classroom name and module'
      });
    }

    // Create classroom
    const classroom = await Classroom.create({
      name,
      description,
      module,
      privacy: privacy || 'Private',
      tags: tags || [],
      owner: req.user._id
    });

    // Automatically add creator as Owner member with Active status
    await ClassroomMember.create({
      classroomId: classroom._id,
      userId: req.user._id,
      role: 'Owner',
      status: 'Active'
    });

    await classroom.populate('owner', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Classroom created successfully',
      data: classroom
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all shared classrooms (public discovery)
 * @route   GET /api/classrooms
 * @access  Private
 */
exports.getSharedClassrooms = async (req, res, next) => {
  try {
    const { module, tag, search, page = 1, limit = 20 } = req.query;

    // Build query for shared classrooms only
    const query = { privacy: 'Shared' };

    if (module) query.module = module;
    if (tag) query.tags = tag;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const pageNum = parseInt(page);
    const limitNum = Math.min(parseInt(limit), 100);
    const skip = (pageNum - 1) * limitNum;

    const classrooms = await Classroom.find(query)
      .populate('owner', 'name email role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Classroom.countDocuments(query);

    res.json({
      success: true,
      data: {
        classrooms,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's classrooms (owned or member)
 * @route   GET /api/classrooms/my
 * @access  Private
 */
exports.getUserClassrooms = async (req, res, next) => {
  try {
    // Find all classrooms where user is an Active member
    const memberships = await ClassroomMember.find({
      userId: req.user._id,
      status: 'Active'
    }).select('classroomId role');

    const classroomIds = memberships.map(m => m.classroomId);

    const classrooms = await Classroom.find({
      _id: { $in: classroomIds }
    })
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });

    // Attach user's role in each classroom
    const classroomsWithRole = classrooms.map(classroom => {
      const membership = memberships.find(
        m => m.classroomId.toString() === classroom._id.toString()
      );
      return {
        ...classroom.toObject(),
        userRole: membership ? membership.role : null
      };
    });

    res.json({
      success: true,
      data: classroomsWithRole
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single classroom details
 * @route   GET /api/classrooms/:id
 * @access  Private (Members only)
 */
exports.getClassroomById = async (req, res, next) => {
  try {
    const classroom = await Classroom.findById(req.params.id)
      .populate('owner', 'name email role')
      .populate('pinnedResources', 'title contentType fileUrl');

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check if user is a member (Active status)
    const membership = await ClassroomMember.findOne({
      classroomId: classroom._id,
      userId: req.user._id,
      status: 'Active'
    });

    // Admin can view any classroom
    if (!membership && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this classroom'
      });
    }

    // Get member count
    const memberCount = await ClassroomMember.countDocuments({
      classroomId: classroom._id,
      status: 'Active'
    });

    res.json({
      success: true,
      data: {
        ...classroom.toObject(),
        memberCount,
        userRole: membership ? membership.role : 'Admin'
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update classroom
 * @route   PUT /api/classrooms/:id
 * @access  Private (Owner only)
 */
exports.updateClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can update this classroom'
      });
    }

    // Update fields
    const { name, description, module, privacy, tags } = req.body;

    if (name) classroom.name = name;
    if (description) classroom.description = description;
    if (module) classroom.module = module;
    if (privacy) classroom.privacy = privacy;
    if (tags) classroom.tags = tags;

    classroom.updatedAt = Date.now();
    await classroom.save();

    res.json({
      success: true,
      message: 'Classroom updated successfully',
      data: classroom
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete classroom
 * @route   DELETE /api/classrooms/:id
 * @access  Private (Owner or Admin)
 */
exports.deleteClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership or admin role
    if (classroom.owner.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner or admin can delete this classroom'
      });
    }

    // Delete all related data
    await ClassroomMember.deleteMany({ classroomId: classroom._id });
    await ClassroomMaterial.deleteMany({ classroomId: classroom._id });
    await ClassroomDiscussion.deleteMany({ classroomId: classroom._id });
    await ClassroomSession.deleteMany({ classroomId: classroom._id });

    // Delete classroom
    await Classroom.deleteOne({ _id: classroom._id });

    // TODO: Notify all members of deletion
    // This will be implemented in the notifications phase

    res.json({
      success: true,
      message: 'Classroom and all related data deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// ============= CLASSROOM MEMBERS =============

/**
 * @desc    Invite a user to classroom
 * @route   POST /api/classrooms/:id/invite
 * @access  Private (Owner only)
 */
exports.inviteMember = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide user email to invite'
      });
    }

    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can invite members'
      });
    }

    // Find user to invite
    const userToInvite = await User.findOne({ email });

    if (!userToInvite) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this email'
      });
    }

    // Check if user is already a member
    const existingMembership = await ClassroomMember.findOne({
      classroomId: classroom._id,
      userId: userToInvite._id
    });

    if (existingMembership) {
      if (existingMembership.status === 'Active') {
        return res.status(400).json({
          success: false,
          message: 'User is already a member of this classroom'
        });
      } else if (existingMembership.status === 'Pending') {
        return res.status(400).json({
          success: false,
          message: 'User already has a pending invitation'
        });
      }
    }

    // Create invitation (Pending membership)
    const invitation = await ClassroomMember.create({
      classroomId: classroom._id,
      userId: userToInvite._id,
      role: 'Member',
      status: 'Pending',
      flowType: 'invitation',
      invitedBy: req.user._id,
      responseStatus: 'Pending'
    });

    // TODO: Send notification to invited user
    // This will be implemented in the notifications phase

    res.status(201).json({
      success: true,
      message: `Invitation sent to ${userToInvite.name}`,
      data: {
        classroomId: classroom._id,
        classroomName: classroom.name,
        invitedUser: {
          id: userToInvite._id,
          name: userToInvite.name,
          email: userToInvite.email
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send join request to a shared classroom
 * @route   POST /api/classrooms/:id/join
 * @access  Private
 */
exports.joinClassroom = async (req, res, next) => {
  try {
    const classroom = await Classroom.findById(req.params.id);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check if classroom is Shared
    if (classroom.privacy !== 'Shared') {
      return res.status(403).json({
        success: false,
        message: 'This is a private classroom. You need an invitation to join.'
      });
    }

    // Check if user is already a member
    const existingMembership = await ClassroomMember.findOne({
      classroomId: classroom._id,
      userId: req.user._id
    });

    if (existingMembership) {
      if (existingMembership.status === 'Active') {
        return res.status(400).json({
          success: false,
          message: 'You are already a member of this classroom'
        });
      } else if (existingMembership.status === 'Pending') {
        return res.status(400).json({
          success: false,
          message: 'Your join request is already pending'
        });
      }
    }

    // Create join request (Pending membership)
    const joinRequest = await ClassroomMember.create({
      classroomId: classroom._id,
      userId: req.user._id,
      role: 'Member',
      status: 'Pending',
      flowType: 'join_request',
      responseStatus: 'Pending'
    });

    // TODO: Send notification to classroom owner
    // This will be implemented in the notifications phase

    res.status(201).json({
      success: true,
      message: 'Join request sent successfully. Waiting for owner approval.',
      data: {
        classroomId: classroom._id,
        classroomName: classroom.name,
        status: 'Pending'
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Accept a direct classroom invitation
 * @route   PUT /api/classrooms/:id/invitations/accept
 * @access  Private
 */
exports.acceptInvitation = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;

    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Pending',
      flowType: 'invitation'
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'No pending invitation found for this classroom'
      });
    }

    membership.status = 'Active';
    membership.joinedAt = Date.now();
    membership.respondedAt = Date.now();
    membership.responseStatus = 'Accepted';
    await membership.save();

    return res.json({
      success: true,
      message: 'Invitation accepted successfully',
      data: {
        classroomId,
        status: membership.status,
        responseStatus: membership.responseStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a direct classroom invitation
 * @route   PUT /api/classrooms/:id/invitations/reject
 * @access  Private
 */
exports.rejectInvitation = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;

    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Pending',
      flowType: 'invitation'
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'No pending invitation found for this classroom'
      });
    }

    membership.status = 'Removed';
    membership.respondedAt = Date.now();
    membership.responseStatus = 'Rejected';
    await membership.save();

    return res.json({
      success: true,
      message: 'Invitation rejected',
      data: {
        classroomId,
        status: membership.status,
        responseStatus: membership.responseStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Approve a join/invite request
 * @route   PUT /api/classrooms/:id/requests/:userId/approve
 * @access  Private (Owner only)
 */
exports.approveRequest = async (req, res, next) => {
  try {
    const { id: classroomId, userId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can approve requests'
      });
    }

    // Find pending membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId,
      status: 'Pending',
      flowType: 'join_request'
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'No pending request found for this user'
      });
    }

    // Approve request
    membership.status = 'Active';
    membership.joinedAt = Date.now();
    membership.respondedAt = Date.now();
    membership.responseStatus = 'Approved';
    await membership.save();

    const notification = await Notification.create({
      userId,
      title: 'Join Request Approved',
      message: `Your request to join '${classroom.name}' was approved.`,
      type: 'join_approved',
      link: `/classrooms/${classroomId}`,
      relatedId: classroom._id,
      relatedType: 'classroom'
    });

    const calendarEvent = await CalendarEvent.create({
      userId,
      title: `Joined: ${classroom.name}`,
      category: 'Classroom Sessions',
      date: new Date(),
      startTime: null,
      endTime: null,
      description: `Your request to join '${classroom.name}' was approved by the classroom owner.`,
      status: 'upcoming',
      isCompleted: false,
      reminderMinutes: 15,
      relatedClassroomId: classroom._id
    });

    await membership.populate('userId', 'name email');

    res.json({
      success: true,
      message: 'Join request approved successfully',
      data: {
        membership,
        notification,
        calendarEvent
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reject a join/invite request
 * @route   PUT /api/classrooms/:id/requests/:userId/reject
 * @access  Private (Owner only)
 */
exports.rejectRequest = async (req, res, next) => {
  try {
    const { id: classroomId, userId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can reject requests'
      });
    }

    // Find pending membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId,
      status: 'Pending',
      flowType: 'join_request'
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'No pending request found for this user'
      });
    }

    membership.status = 'Removed';
    membership.respondedAt = Date.now();
    membership.responseStatus = 'Denied';
    await membership.save();

    // TODO: Send notification to user about rejection
    // This will be implemented in the notifications phase

    res.json({
      success: true,
      message: 'Join request rejected'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove a member from classroom
 * @route   DELETE /api/classrooms/:id/members/:userId
 * @access  Private (Owner only)
 */
exports.removeMember = async (req, res, next) => {
  try {
    const { id: classroomId, userId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can remove members'
      });
    }

    // Cannot remove the owner
    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Classroom owner cannot be removed. Delete the classroom instead.'
      });
    }

    // Find active membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId,
      status: 'Active'
    });

    if (!membership) {
      return res.status(404).json({
        success: false,
        message: 'Member not found in this classroom'
      });
    }

    // Remove member
    membership.status = 'Removed';
    await membership.save();

    // TODO: Send notification to removed member
    // This will be implemented in the notifications phase

    res.json({
      success: true,
      message: 'Member removed from classroom'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all active members of a classroom
 * @route   GET /api/classrooms/:id/members
 * @access  Private (Members only)
 */
exports.getMembers = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check if user is a member
    const userMembership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!userMembership && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this classroom'
      });
    }

    // Get all active members
    const members = await ClassroomMember.find({
      classroomId,
      status: 'Active'
    })
      .populate('userId', 'name email role trustScore')
      .sort({ joinedAt: 1 });

    res.json({
      success: true,
      data: members
    });
  } catch (error) {
    next(error);
  }
};

// ============= CLASSROOM MATERIALS =============

// Configure multer for classroom materials
const classroomMaterialStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join('uploads', 'classroom-materials');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueName = `${req.user._id}_${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  }
});

const classroomMaterialUpload = multer({
  storage: classroomMaterialStorage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx|mp3|mp4|jpg|jpeg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    if (extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type for classroom materials.'));
    }
  }
});

exports.classroomMaterialUpload = classroomMaterialUpload;

/**
 * @desc    Share material in classroom
 * @route   POST /api/classrooms/:id/materials
 * @access  Private (Members only)
 */
exports.shareMaterial = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;
    const { title, link, type } = req.body;

    // Validate required fields
    if (!title || !type) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({
        success: false,
        message: 'Please provide title and type'
      });
    }

    // Check if classroom exists
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!membership) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(403).json({
        success: false,
        message: 'You must be a member to share materials in this classroom'
      });
    }

    // Validate based on type
    let fileUrl = null;
    let linkUrl = null;

    if (type === 'File') {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please upload a file'
        });
      }
      fileUrl = req.file.path.replace(/\\/g, '/');
    } else if (type === 'Link') {
      if (!link) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a link'
        });
      }
      linkUrl = link;
    } else if (type === 'Note') {
      // Note type doesn't require file or link, just title (can have description in title)
    }

    // Create classroom material
    const material = await ClassroomMaterial.create({
      classroomId,
      uploadedBy: req.user._id,
      title,
      fileUrl,
      link: linkUrl,
      type
    });

    await material.populate('uploadedBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Material shared successfully in classroom',
      data: material
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    next(error);
  }
};

/**
 * @desc    Get all materials in a classroom
 * @route   GET /api/classrooms/:id/materials
 * @access  Private (Members only)
 */
exports.getClassroomMaterials = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;

    // Check if classroom exists
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!membership && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You must be a member to view classroom materials'
      });
    }

    // Get materials
    const materials = await ClassroomMaterial.find({ classroomId })
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: materials
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete classroom material
 * @route   DELETE /api/classrooms/:id/materials/:materialId
 * @access  Private (Uploader or Owner only)
 */
exports.deleteClassroomMaterial = async (req, res, next) => {
  try {
    const { id: classroomId, materialId } = req.params;

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    const material = await ClassroomMaterial.findById(materialId);
    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Material not found'
      });
    }

    // Check if material belongs to this classroom
    if (material.classroomId.toString() !== classroomId) {
      return res.status(400).json({
        success: false,
        message: 'Material does not belong to this classroom'
      });
    }

    // Check if user is uploader or classroom owner
    const isUploader = material.uploadedBy.toString() === req.user._id.toString();
    const isOwner = classroom.owner.toString() === req.user._id.toString();

    if (!isUploader && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only the uploader or classroom owner can delete this material'
      });
    }

    // Delete file if it exists
    if (material.fileUrl && fs.existsSync(material.fileUrl)) {
      fs.unlinkSync(material.fileUrl);
    }

    // Delete material
    await ClassroomMaterial.deleteOne({ _id: material._id });

    res.json({
      success: true,
      message: 'Classroom material deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// ============= CLASSROOM DISCUSSIONS =============

/**
 * @desc    Post a message or reply in classroom discussion
 * @route   POST /api/classrooms/:id/discussions
 * @access  Private (Members only)
 */
exports.postDiscussion = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;
    const { content, parentId } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        message: 'Please provide content'
      });
    }

    const moderation = buildModerationResult({ content });
    if (moderation.isBlocked) {
      await createNotification(
        req.user._id,
        'Message Blocked',
        `Your message was blocked due to inappropriate language (${moderation.matches.join(', ')}).`,
        'system',
        { type: 'pre-moderation', matches: moderation.matches },
        `/classrooms/${classroomId}`,
      );
      return res.status(400).json({
        success: false,
        message: 'Message blocked due to inappropriate language.'
      });
    }

    // Check if classroom exists
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'You must be a member to post in this classroom'
      });
    }

    // If parentId provided, verify it exists and belongs to same classroom
    if (parentId) {
      const parentDiscussion = await ClassroomDiscussion.findById(parentId);
      if (!parentDiscussion || parentDiscussion.classroomId.toString() !== classroomId) {
        return res.status(400).json({
          success: false,
          message: 'Invalid parent discussion'
        });
      }
    }

    // Create discussion post
    const discussion = await ClassroomDiscussion.create({
      classroomId,
      postedBy: req.user._id,
      content,
      parentId: parentId || null
    });

    await discussion.populate('postedBy', 'name email role');

    res.status(201).json({
      success: true,
      message: parentId ? 'Reply posted successfully' : 'Discussion posted successfully',
      data: discussion
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all discussions in a classroom
 * @route   GET /api/classrooms/:id/discussions
 * @access  Private (Members only)
 */
exports.getDiscussions = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;

    // Check if classroom exists
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!membership && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You must be a member to view discussions'
      });
    }

    // Get all discussions for this classroom
    const discussions = await ClassroomDiscussion.find({ classroomId })
      .populate('postedBy', 'name email role')
      .populate('parentId')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: discussions
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a discussion post
 * @route   DELETE /api/classrooms/:id/discussions/:discussionId
 * @access  Private (Poster or Owner only)
 */
exports.deleteDiscussion = async (req, res, next) => {
  try {
    const { id: classroomId, discussionId } = req.params;

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    const discussion = await ClassroomDiscussion.findById(discussionId);
    if (!discussion) {
      return res.status(404).json({
        success: false,
        message: 'Discussion not found'
      });
    }

    // Check if discussion belongs to this classroom
    if (discussion.classroomId.toString() !== classroomId) {
      return res.status(400).json({
        success: false,
        message: 'Discussion does not belong to this classroom'
      });
    }

    // Check if user is poster or classroom owner
    const isPoster = discussion.postedBy.toString() === req.user._id.toString();
    const isOwner = classroom.owner.toString() === req.user._id.toString();

    if (!isPoster && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only the poster or classroom owner can delete this discussion'
      });
    }

    // Delete discussion
    await ClassroomDiscussion.deleteOne({ _id: discussion._id });

    // Also delete any replies to this discussion
    await ClassroomDiscussion.deleteMany({ parentId: discussion._id });

    res.json({
      success: true,
      message: 'Discussion deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// ============= CLASSROOM SESSIONS =============

/**
 * @desc    Schedule a peer-learning session
 * @route   POST /api/classrooms/:id/sessions
 * @access  Private (Members only)
 */
exports.scheduleSession = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;
    const {
      title,
      description,
      date,
      time,
      startTime,
      endTime,
      duration,
      participants = []
    } = req.body;

    const normalizeDate = (value) => {
      if (value instanceof Date) return value;
      const raw = String(value || '').trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return new Date(`${raw}T12:00:00.000Z`);
      }
      const parsed = new Date(raw);
      return Number.isNaN(parsed.getTime()) ? null : parsed;
    };

    // Validate required fields
    const resolvedStartTime = startTime || time;
    if (!title || !date || !resolvedStartTime || !duration) {
      return res.status(400).json({
        success: false,
        message: 'Please provide title, date, time, and duration'
      });
    }

    let resolvedEndTime = endTime;
    if (!resolvedEndTime) {
      const parsedDuration = Number(duration) || 0;
      const match = String(resolvedStartTime).match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (match) {
        const hour = Number(match[1]);
        const minute = Number(match[2]);
        const period = match[3].toUpperCase();
        const hour24 = (hour % 12) + (period === 'PM' ? 12 : 0);
        const total = hour24 * 60 + minute + parsedDuration;
        const endHour24 = Math.floor(total / 60) % 24;
        const endMin = total % 60;
        const endPeriod = endHour24 >= 12 ? 'PM' : 'AM';
        const endHour12 = endHour24 % 12 || 12;
        resolvedEndTime = `${String(endHour12).padStart(2, '0')}:${String(endMin).padStart(2, '0')} ${endPeriod}`;
      } else {
        resolvedEndTime = resolvedStartTime;
      }
    }

    const normalizedSessionDate = normalizeDate(date);
    if (!normalizedSessionDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid session date'
      });
    }

    // Check if classroom exists
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'You must be a member to schedule sessions'
      });
    }

    // Create session
    const session = await ClassroomSession.create({
      classroomId,
      scheduledBy: req.user._id,
      title,
      description,
      date: normalizedSessionDate,
      startTime: resolvedStartTime,
      endTime: resolvedEndTime,
      duration,
      participants
    });

    const activeMembers = await ClassroomMember.find({
      classroomId,
      status: 'Active'
    }).select('userId');

    const memberUserIds = activeMembers
      .map((member) => member.userId?.toString())
      .filter(Boolean);

    const participantUserIds = (Array.isArray(participants) ? participants : [])
      .map((participant) => {
        if (participant && typeof participant === 'object') {
          return participant.id || participant.userId || null;
        }
        return participant || null;
      })
      .map((value) => String(value || '').trim())
      .filter((value) => /^[a-fA-F0-9]{24}$/.test(value));

    const participantEmails = (Array.isArray(participants) ? participants : [])
      .map((participant) => {
        if (!participant || typeof participant !== 'object') return '';
        return String(participant.email || '').trim().toLowerCase();
      })
      .filter(Boolean);

    let participantIdsFromEmails = [];
    if (participantEmails.length > 0) {
      const usersByEmail = await User.find({ email: { $in: [...new Set(participantEmails)] } }).select('_id');
      participantIdsFromEmails = usersByEmail.map((user) => user._id?.toString()).filter(Boolean);
    }

    const uniqueUserIds = [...new Set([
      req.user._id.toString(),
      ...memberUserIds,
      ...participantUserIds,
      ...participantIdsFromEmails
    ])];

    const sessionDateLabel = normalizedSessionDate.toLocaleDateString('en-GB');

    const eventDocs = uniqueUserIds.map((memberUserId) => ({
      userId: memberUserId,
      title,
      category: memberUserId === req.user._id.toString() ? 'My Sessions' : 'Classroom Sessions',
      date: normalizedSessionDate,
      startTime: resolvedStartTime,
      endTime: resolvedEndTime,
      description: description || `Session in ${classroom.name}`,
      status: 'upcoming',
      isCompleted: false,
      reminderMinutes: 15,
      relatedClassroomId: classroom._id,
      relatedSessionId: session._id
    }));

    const notificationDocs = uniqueUserIds.map((memberUserId) => ({
      userId: memberUserId,
      title: 'New Classroom Session',
      message: `A new session '${title}' is scheduled on ${sessionDateLabel} at ${resolvedStartTime} in '${classroom.name}'.`,
      type: 'session',
      link: `/classrooms/${classroomId}`,
      relatedId: session._id,
      relatedType: 'session'
    }));

    const createdCalendarEvents = eventDocs.length > 0
      ? await CalendarEvent.insertMany(eventDocs)
      : [];

    const createdNotifications = notificationDocs.length > 0
      ? await Notification.insertMany(notificationDocs)
      : [];

    await session.populate('scheduledBy', 'name email');

    res.status(201).json({
      success: true,
      message: 'Session scheduled successfully. All members have been notified.',
      data: {
        session,
        calendarEvents: createdCalendarEvents,
        notifications: createdNotifications
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all sessions in a classroom
 * @route   GET /api/classrooms/:id/sessions
 * @access  Private (Members only)
 */
exports.getSessions = async (req, res, next) => {
  try {
    const { id: classroomId } = req.params;

    // Check if classroom exists
    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check membership
    const membership = await ClassroomMember.findOne({
      classroomId,
      userId: req.user._id,
      status: 'Active'
    });

    if (!membership && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'You must be a member to view sessions'
      });
    }

    // Get all sessions for this classroom
    const sessions = await ClassroomSession.find({ classroomId })
      .populate('scheduledBy', 'name email')
      .sort({ date: 1, time: 1 }); // Sort by date and time

    res.json({
      success: true,
      data: sessions
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel a session
 * @route   DELETE /api/classrooms/:id/sessions/:sessionId
 * @access  Private (Scheduler or Owner only)
 */
exports.cancelSession = async (req, res, next) => {
  try {
    const { id: classroomId, sessionId } = req.params;

    const classroom = await Classroom.findById(classroomId);
    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    const session = await ClassroomSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    // Check if session belongs to this classroom
    if (session.classroomId.toString() !== classroomId) {
      return res.status(400).json({
        success: false,
        message: 'Session does not belong to this classroom'
      });
    }

    // Check if user is scheduler or classroom owner
    const isScheduler = session.scheduledBy.toString() === req.user._id.toString();
    const isOwner = classroom.owner.toString() === req.user._id.toString();

    if (!isScheduler && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Only the scheduler or classroom owner can cancel this session'
      });
    }

    // Delete session
    await ClassroomSession.deleteOne({ _id: session._id });

    // TODO: Notify all members about cancellation
    // This will be implemented in the notifications phase

    res.json({
      success: true,
      message: 'Session cancelled successfully'
    });
  } catch (error) {
    next(error);
  }
};

// ============= PINNED RESOURCES =============

/**
 * @desc    Pin a material to classroom
 * @route   PUT /api/classrooms/:id/pin/:materialId
 * @access  Private (Owner only)
 */
exports.pinMaterial = async (req, res, next) => {
  try {
    const { id: classroomId, materialId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can pin materials'
      });
    }

    // Check if material is already pinned
    if (classroom.pinnedResources.includes(materialId)) {
      return res.status(400).json({
        success: false,
        message: 'Material is already pinned'
      });
    }

    // Limit pinned resources to 5
    if (classroom.pinnedResources.length >= 5) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 5 materials can be pinned. Please unpin a material first.'
      });
    }

    // Add to pinned resources
    classroom.pinnedResources.push(materialId);
    classroom.updatedAt = Date.now();
    await classroom.save();

    await classroom.populate('pinnedResources', 'title contentType');

    res.json({
      success: true,
      message: 'Material pinned successfully',
      data: {
        classroomId: classroom._id,
        pinnedResources: classroom.pinnedResources
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Unpin a material from classroom
 * @route   PUT /api/classrooms/:id/unpin/:materialId
 * @access  Private (Owner only)
 */
exports.unpinMaterial = async (req, res, next) => {
  try {
    const { id: classroomId, materialId } = req.params;

    const classroom = await Classroom.findById(classroomId);

    if (!classroom) {
      return res.status(404).json({
        success: false,
        message: 'Classroom not found'
      });
    }

    // Check ownership
    if (classroom.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the classroom owner can unpin materials'
      });
    }

    // Check if material is pinned
    if (!classroom.pinnedResources.includes(materialId)) {
      return res.status(400).json({
        success: false,
        message: 'Material is not pinned'
      });
    }

    // Remove from pinned resources
    classroom.pinnedResources = classroom.pinnedResources.filter(
      id => id.toString() !== materialId
    );
    classroom.updatedAt = Date.now();
    await classroom.save();

    res.json({
      success: true,
      message: 'Material unpinned successfully',
      data: {
        classroomId: classroom._id,
        pinnedResources: classroom.pinnedResources
      }
    });
  } catch (error) {
    next(error);
  }
};
