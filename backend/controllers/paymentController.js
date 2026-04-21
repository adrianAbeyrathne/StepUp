const Stripe = require('stripe');
const PDFDocument = require('pdfkit');
const mongoose = require('mongoose');
const Classroom = require('../models/Classroom');
const ClassroomMember = require('../models/ClassroomMember');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { createNotification, createBulkNotifications } = require('./notificationController');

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

function formatDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().replace('T', ' ').slice(0, 19);
}

function buildInvoiceNumber(paymentIntentId, createdAt) {
  const date = createdAt ? new Date(createdAt) : new Date();
  const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = String(paymentIntentId || '').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
  return `INV-${ymd}-${suffix || '000000'}`;
}

function formatMaskedCard(card) {
  const last4 = String(card?.last4 || '').trim();
  if (!last4) return '**** ***********';
  return `**** ***********${last4}`;
}

function normalizeText(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const hasHighBytes = /[\x80-\xFF]/.test(raw);
  const maybeFixed = hasHighBytes ? Buffer.from(raw, 'latin1').toString('utf8') : raw;
  return maybeFixed
    .replace(/[\x00-\x1F\x7F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatAddress(address) {
  if (!address) return '';
  const parts = [address.line1, address.line2, address.city, address.state, address.postal_code, address.country]
    .map((part) => normalizeText(part))
    .filter(Boolean);
  return parts.join(', ');
}

function drawSectionHeader(doc, title) {
  doc.save();
  doc.fillColor('#111827').fontSize(12).text(title);
  const y = doc.y + 4;
  doc.moveTo(doc.page.margins.left, y)
    .lineTo(doc.page.width - doc.page.margins.right, y)
    .lineWidth(1)
    .strokeColor('#E5E7EB')
    .stroke();
  doc.restore();
  doc.moveDown(0.6);
}

function calculateCuts(amountLkr) {
  const safeAmount = Number.isFinite(amountLkr) ? amountLkr : 0;
  const tutorCut = Math.round(safeAmount * 0.7);
  const platformCut = Math.max(0, safeAmount - tutorCut);
  return { tutorCut, platformCut };
}

async function persistPaymentIfMissing({
  intent,
  classroom,
  user,
  payer,
}) {
  if (!intent?.id || !user?._id) return null;

  const existing = await Payment.findOne({ paymentIntentId: intent.id });
  if (existing) return existing;

  const amountLkr = Math.round((intent.amount_received || intent.amount || 0) / 100);
  const { tutorCut, platformCut } = calculateCuts(amountLkr);

  const tutorId = classroom?.owner || null;
  let tutorName = '';
  if (tutorId) {
    const tutor = await User.findById(tutorId).select('name email');
    tutorName = tutor?.name || tutor?.email || '';
  }

  const payment = await Payment.create({
    paymentIntentId: intent.id,
    userId: user._id,
    userName: user?.name || '',
    userEmail: user?.email || '',
    classroomId: classroom?._id,
    classroomName: classroom?.name || intent.metadata?.classroomName || 'Classroom',
    amountLkr,
    currency: intent.currency || 'lkr',
    status: intent.status || 'succeeded',
    method: 'card',
    paidAt: intent.created ? new Date(intent.created * 1000) : new Date(),
    tutorId,
    tutorName,
    tutorCutLkr: tutorCut,
    platformCutLkr: platformCut,
    payerName: payer?.name || '',
    payerEmail: payer?.email || '',
    payerPhone: payer?.phone || '',
    metadata: intent.metadata || {},
  });

  return payment;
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
    const classroomObjectId = toObjectIdOrNull(metadataClassroomId);
    const classroom = classroomObjectId
      ? await Classroom.findById(classroomObjectId).select('name price owner')
      : null;

    const charge = intent.charges?.data?.[0] || null;
    const billing = charge?.billing_details || {};
    const payer = {
      name: billing?.name || '',
      email: billing?.email || '',
      phone: billing?.phone || '',
    };

    await persistPaymentIfMissing({ intent, classroom, user: req.user, payer });
    const enrollment = await enrollUserInClassroomIfPossible({
      classroomId: metadataClassroomId,
      userId: req.user?._id,
    });

    const amountLkr = Math.round((intent.amount_received || intent.amount || 0) / 100);
    const { tutorCut, platformCut } = calculateCuts(amountLkr);
    const classroomLabel = classroom?.name || intent.metadata?.classroomName || 'Classroom';

    if (req.user?._id) {
      await createNotification(
        req.user._id,
        'Payment Successful',
        `Your payment of LKR ${amountLkr} for ${classroomLabel} was successful.`,
        'payment',
        { amountLkr, classroomId: metadataClassroomId },
        `/classrooms/${metadataClassroomId}`,
      );
    }

    if (classroom?.owner) {
      await createNotification(
        classroom.owner,
        'New Classroom Payment',
        `LKR ${amountLkr} paid by ${req.user?.name || req.user?.email || 'a user'} for ${classroomLabel}.`,
        'payment',
        { amountLkr, classroomId: metadataClassroomId, userId: req.user?._id, tutorCut, platformCut },
        `/admin?tab=analytics`,
      );
    }

    const adminUsers = await User.find({ role: 'Admin' }).select('_id');
    if (adminUsers.length > 0) {
      const adminIds = adminUsers.map((admin) => admin._id);
      await createBulkNotifications(
        adminIds,
        'Payment Received',
        `LKR ${amountLkr} paid by ${req.user?.name || req.user?.email || 'a user'} for ${classroomLabel}.`,
        'payment',
        { amountLkr, classroomId: metadataClassroomId, userId: req.user?._id, tutorCut, platformCut },
        `/admin?tab=analytics`,
      );
    }

    return res.json({
      success: true,
      message: 'Payment confirmed successfully.',
      data: {
        paymentIntentId: intent.id,
        status: intent.status,
        amountLkr,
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

        const classroomObjectId = toObjectIdOrNull(classroomId);
        const classroom = classroomObjectId
          ? await Classroom.findById(classroomObjectId).select('name price owner')
          : null;
        const user = await User.findById(userId).select('name email');

        if (user) {
          const charge = paymentIntent.charges?.data?.[0] || null;
          const billing = charge?.billing_details || {};
          const payer = {
            name: billing?.name || '',
            email: billing?.email || '',
            phone: billing?.phone || '',
          };

          const payment = await persistPaymentIfMissing({ intent: paymentIntent, classroom, user, payer });
          if (payment) {
            const amountLkr = payment.amountLkr || 0;
            const { tutorCut, platformCut } = calculateCuts(amountLkr);
            const classroomLabel = classroom?.name || paymentIntent.metadata?.classroomName || 'Classroom';

            await createNotification(
              user._id,
              'Payment Successful',
              `Your payment of LKR ${amountLkr} for ${classroomLabel} was successful.`,
              'payment',
              { amountLkr, classroomId },
              `/classrooms/${classroomId}`,
            );

            if (classroom?.owner) {
              await createNotification(
                classroom.owner,
                'New Classroom Payment',
                `LKR ${amountLkr} paid by ${user?.name || user?.email || 'a user'} for ${classroomLabel}.`,
                'payment',
                { amountLkr, classroomId, userId, tutorCut, platformCut },
                `/admin?tab=analytics`,
              );
            }

            const adminUsers = await User.find({ role: 'Admin' }).select('_id');
            if (adminUsers.length > 0) {
              const adminIds = adminUsers.map((admin) => admin._id);
              await createBulkNotifications(
                adminIds,
                'Payment Received',
                `LKR ${amountLkr} paid by ${user?.name || user?.email || 'a user'} for ${classroomLabel}.`,
                'payment',
                { amountLkr, classroomId, userId, tutorCut, platformCut },
                `/admin?tab=analytics`,
              );
            }
          }
        }
      }
    }

    return res.json({ received: true });
  } catch (error) {
    return next(error);
  }
};

exports.downloadClassroomPaymentReceipt = async (req, res, next) => {
  try {
    const stripe = getStripeClient();
    const { classroomId, paymentIntentId } = req.params;
    const payerQuery = {
      name: String(req.query?.payerName || '').trim(),
      email: String(req.query?.payerEmail || '').trim(),
      phone: String(req.query?.payerPhone || '').trim(),
      addressLine: String(req.query?.payerAddressLine || '').trim(),
      city: String(req.query?.payerCity || '').trim(),
      country: String(req.query?.payerCountry || '').trim(),
      postalCode: String(req.query?.payerPostalCode || '').trim(),
    };

    if (!paymentIntentId) {
      return res.status(400).json({
        success: false,
        message: 'Payment intent ID is required.',
      });
    }

    const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
      expand: ['charges.data.payment_method_details'],
    });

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
    const classroomObjectId = toObjectIdOrNull(metadataClassroomId);
    const classroom = classroomObjectId
      ? await Classroom.findById(classroomObjectId).select('name module price')
      : null;

    const charge = intent.charges?.data?.[0] || null;
    const billing = charge?.billing_details || {};
    const effectiveBilling = {
      name: payerQuery.name || billing.name,
      email: payerQuery.email || billing.email,
      phone: payerQuery.phone || billing.phone,
      address: {
        line1: payerQuery.addressLine || billing.address?.line1,
        city: payerQuery.city || billing.address?.city,
        country: payerQuery.country || billing.address?.country,
        postal_code: payerQuery.postalCode || billing.address?.postal_code,
      },
    };
    const cardDetails = charge?.payment_method_details?.card || {};
    const invoiceNumber = buildInvoiceNumber(intent.id, intent.created ? intent.created * 1000 : null);

    const amountLkr = Math.round((intent.amount_received || intent.amount || 0) / 100);
    const paidAt = formatDate(intent.created ? intent.created * 1000 : null);

    const fileName = `receipt-${invoiceNumber}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    const doc = new PDFDocument({ margin: 40 });
    doc.pipe(res);

    doc.rect(doc.page.margins.left, doc.page.margins.top - 10, doc.page.width - doc.page.margins.left - doc.page.margins.right, 50)
      .fill('#111827');
    doc.fillColor('#FFFFFF').fontSize(18).text('StepUp Payment Receipt', doc.page.margins.left + 12, doc.page.margins.top + 4);
    doc.fillColor('#6B7280').fontSize(10).text(`Invoice ${invoiceNumber}`, doc.page.margins.left + 12, doc.page.margins.top + 26);
    doc.moveDown(4);

    doc.fillColor('#111827').fontSize(11).text(`Status: ${intent.status}`);
    doc.text(`Paid At: ${paidAt}`);
    doc.moveDown(0.6);

    drawSectionHeader(doc, 'Payer Details');
    doc.fontSize(11).fillColor('#111827');
    doc.text(`Name: ${normalizeText(effectiveBilling.name) || normalizeText(req.user?.name) || ''}`);
    doc.text(`Email: ${normalizeText(effectiveBilling.email) || normalizeText(req.user?.email) || ''}`);
    doc.text(`Phone: ${normalizeText(effectiveBilling.phone) || ''}`);
    // Address removed to avoid encoding issues from upstream cardholder inputs.
    doc.moveDown(0.4);

    drawSectionHeader(doc, 'User Details');
    doc.fontSize(11).fillColor('#111827');
    doc.text(`User Name: ${normalizeText(req.user?.name) || ''}`);
    doc.text(`User Email: ${normalizeText(req.user?.email) || ''}`);
    doc.text(`Role: ${normalizeText(req.user?.role) || ''}`);
    doc.moveDown(0.4);

    drawSectionHeader(doc, 'Classroom Details');
    doc.fontSize(11).fillColor('#111827');
    doc.text(`Classroom: ${normalizeText(classroom?.name) || normalizeText(intent.metadata?.classroomName) || 'Classroom'}`);
    if (classroom?.module) doc.text(`Module: ${normalizeText(classroom.module)}`);
    doc.text(`Amount (LKR): ${amountLkr}`);
    doc.moveDown(0.4);

    drawSectionHeader(doc, 'Payment Details');
    doc.fontSize(11).fillColor('#111827');
    doc.text(`Currency: ${(intent.currency || '').toUpperCase() || 'LKR'}`);
    doc.text(`Card: ${formatMaskedCard(cardDetails)}`);
    if (cardDetails?.brand) doc.text(`Card Brand: ${normalizeText(cardDetails.brand)}`);

    doc.end();
  } catch (error) {
    return next(error);
  }
};
