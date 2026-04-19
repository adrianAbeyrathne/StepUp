const Stripe = require('stripe');
const mongoose = require('mongoose');
const Classroom = require('../models/Classroom');
const ClassroomMember = require('../models/ClassroomMember');

function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    const error = new Error('Stripe is not configured. Missing STRIPE_SECRET_KEY.');
    error.statusCode = 500;
    throw error;
  }

  return new Stripe(secretKey);
}

function normalizeLkrAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return 0;
  return Math.max(0, Math.round(amount));
}

function toObjectIdOrNull(value) {
  if (!value) return null;
  if (!mongoose.Types.ObjectId.isValid(value)) return null;
  return new mongoose.Types.ObjectId(value);
}

async function enrollUserInClassroomIfPossible({ classroomId, userId }) {
  const classroomObjectId = toObjectIdOrNull(classroomId);
  const userObjectId = toObjectIdOrNull(userId);

  if (!classroomObjectId || !userObjectId) {
    return { enrolled: false, reason: 'non-mongo-identifiers' };
  }

  const classroom = await Classroom.findById(classroomObjectId).select('_id');
  if (!classroom) {
    return { enrolled: false, reason: 'classroom-not-found' };
  }

  const existingMember = await ClassroomMember.findOne({
    classroomId: classroomObjectId,
    userId: userObjectId,
  });

  if (existingMember) {
    if (existingMember.status !== 'Active' || existingMember.role !== 'Member') {
      existingMember.status = 'Active';
      existingMember.role = existingMember.role || 'Member';
      existingMember.flowType = existingMember.flowType || 'direct';
      existingMember.respondedAt = new Date();
      existingMember.responseStatus = 'Approved';
      await existingMember.save();
    }
  } else {
    await ClassroomMember.create({
      classroomId: classroomObjectId,
      userId: userObjectId,
      role: 'Member',
      status: 'Active',
      flowType: 'direct',
      respondedAt: new Date(),
      responseStatus: 'Approved',
    });
  }

  await Classroom.updateOne(
    { _id: classroomObjectId },
    { $addToSet: { members: userObjectId } }
  );

  return { enrolled: true };
}

exports.createClassroomPaymentIntent = async (req, res, next) => {
  try {
    const stripe = getStripeClient();
    const { classroomId } = req.params;
    const requestedAmount = normalizeLkrAmount(req.body?.amountLkr);
    const requestedClassroomName = String(req.body?.classroomName || '').trim();

    let classroom = null;
    if (mongoose.Types.ObjectId.isValid(classroomId)) {
      try {
        classroom = await Classroom.findById(classroomId).select('name price');
      } catch (dbError) {
        classroom = null;
      }
    }

    const amountLkr = classroom
      ? normalizeLkrAmount(classroom.price)
      : requestedAmount;

    if (!amountLkr || amountLkr <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This classroom does not require a payment.',
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountLkr * 100,
      currency: 'lkr',
      automatic_payment_methods: { enabled: true },
      metadata: {
        classroomId: String(classroomId || ''),
        classroomName: classroom?.name || requestedClassroomName || 'Classroom',
        userId: String(req.user?._id || ''),
        userEmail: String(req.user?.email || ''),
        source: 'classroom-payment',
      },
    });

    return res.json({
      success: true,
      data: {
        paymentIntentId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret,
        amountLkr,
        classroomName: classroom?.name || requestedClassroomName || 'Classroom',
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.confirmClassroomPayment = async (req, res, next) => {
  try {
    const stripe = getStripeClient();
    const { classroomId } = req.params;
    const { paymentIntentId } = req.body || {};

    if (!paymentIntentId) {
      return res.status(400).json({
        success: false,
        message: 'Payment intent ID is required.',
      });
    }

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (!intent || intent.status !== 'succeeded') {
      return res.status(400).json({
        success: false,
        message: 'Payment has not been completed successfully.',
      });
    }

    const metadataUserId = String(intent.metadata?.userId || '');
    if (metadataUserId && metadataUserId !== String(req.user?._id || '')) {
      return res.status(403).json({
        success: false,
        message: 'Payment verification user mismatch.',
      });
    }

    const metadataClassroomId = String(intent.metadata?.classroomId || classroomId || '');
    const enrollment = await enrollUserInClassroomIfPossible({
      classroomId: metadataClassroomId,
      userId: req.user?._id,
    });

    return res.json({
      success: true,
      message: 'Payment confirmed successfully.',
      data: {
        paymentIntentId: intent.id,
        status: intent.status,
        amountLkr: Math.round((intent.amount_received || intent.amount || 0) / 100),
        enrolled: enrollment.enrolled,
        enrollmentReason: enrollment.reason || null,
      },
    });
  } catch (error) {
    return next(error);
  }
};

exports.handleStripeWebhook = async (req, res, next) => {
  try {
    const stripe = getStripeClient();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    const signature = req.headers['stripe-signature'];

    let event;

    if (webhookSecret && signature) {
      event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
    } else {
      // Development fallback when webhook signing is not configured.
      const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : req.body;
      event = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
    }

    if (event?.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data?.object || {};
      const classroomId = String(paymentIntent.metadata?.classroomId || '');
      const userId = String(paymentIntent.metadata?.userId || '');

      if (classroomId && userId) {
        await enrollUserInClassroomIfPossible({ classroomId, userId });
      }
    }

    return res.json({ received: true });
  } catch (error) {
    return next(error);
  }
};
