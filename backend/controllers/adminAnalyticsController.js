const Payment = require('../models/Payment');
const User = require('../models/User');
const PDFDocument = require('pdfkit');

function normalizeRange(range) {
  const value = String(range || '').toLowerCase();
  if (value === 'daily' || value === 'day') return 'daily';
  if (value === 'yearly' || value === 'annual' || value === 'annually') return 'yearly';
  return 'monthly';
}

function parseFilterDate(value) {
  if (!value) return null;
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

function normalizeAmountFilter(value) {
  const raw = String(value || '').toLowerCase();
  if (raw === 'under500') return { label: 'under500', min: null, max: 499 };
  if (raw === '500to1000') return { label: '500to1000', min: 500, max: 1000 };
  if (raw === 'exact1000') return { label: 'exact1000', min: 1000, max: 1000 };
  return { label: 'all', min: null, max: null };
}

function buildDateBuckets(range, count, selectedDate) {
  const now = new Date();
  const buckets = [];

  if (range === 'daily') {
    if (selectedDate) {
      const start = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate());
      const end = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate(), 23, 59, 59, 999);
      buckets.push({
        label: start.toLocaleDateString('en-US'),
        key: start.toISOString().slice(0, 10),
        start,
        end,
      });
      return buckets;
    }

    const days = Math.max(1, Number(count) || 7);
    for (let i = days - 1; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
      buckets.push({
        label: start.toLocaleDateString('en-US'),
        key: start.toISOString().slice(0, 10),
        start,
        end,
      });
    }
    return buckets;
  }

  if (range === 'yearly') {
    const years = Math.max(1, Number(count) || 5);
    for (let i = years - 1; i >= 0; i -= 1) {
      const year = now.getFullYear() - i;
      buckets.push({
        label: `${year}`,
        key: `${year}`,
        start: new Date(year, 0, 1),
        end: new Date(year, 11, 31, 23, 59, 59, 999),
      });
    }
  } else {
    const months = Math.max(1, Number(count) || 6);
    for (let i = months - 1; i >= 0; i -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth();
      const label = date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      buckets.push({
        label,
        key: `${year}-${month + 1}`,
        start: new Date(year, month, 1),
        end: new Date(year, month + 1, 0, 23, 59, 59, 999),
      });
    }
  }

  return buckets;
}

function isWithinRange(value, start, end) {
  if (!value) return false;
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return false;
  return time >= start.getTime() && time <= end.getTime();
}

exports.getAdminAnalyticsOverview = async (req, res, next) => {
  try {
    const range = normalizeRange(req.query?.range);
    const bucketCount = range === 'yearly'
      ? Number(req.query?.years || 5)
      : range === 'daily'
        ? Number(req.query?.days || 7)
        : Number(req.query?.months || 6);
    const amountFilter = normalizeAmountFilter(req.query?.amount);
    const selectedDate = parseFilterDate(req.query?.date);

    const buckets = buildDateBuckets(range, bucketCount, selectedDate);
    const startDate = buckets[0]?.start || new Date();
    const endDate = buckets[buckets.length - 1]?.end || new Date();

    const paymentQuery = {
      paidAt: { $gte: startDate, $lte: endDate },
    };

    if (amountFilter.min !== null) paymentQuery.amountLkr = { ...paymentQuery.amountLkr, $gte: amountFilter.min };
    if (amountFilter.max !== null) paymentQuery.amountLkr = { ...paymentQuery.amountLkr, $lte: amountFilter.max };

    const [payments, users] = await Promise.all([
      Payment.find(paymentQuery).lean(),
      User.find({ createdAt: { $gte: startDate, $lte: endDate } }).lean(),
    ]);

    const paymentSeries = buckets.map((bucket) => {
      const matched = payments.filter((payment) => isWithinRange(payment.paidAt, bucket.start, bucket.end));
      const totalRevenue = matched.reduce((sum, item) => sum + (item.amountLkr || 0), 0);
      const tutorCut = matched.reduce((sum, item) => sum + (item.tutorCutLkr || 0), 0);
      const platformCut = matched.reduce((sum, item) => sum + (item.platformCutLkr || 0), 0);
      return {
        label: bucket.label,
        totalRevenue,
        tutorCut,
        platformCut,
        count: matched.length,
      };
    });

    const trafficSeries = buckets.map((bucket) => {
      const count = users.filter((user) => isWithinRange(user.createdAt, bucket.start, bucket.end)).length;
      return { label: bucket.label, count };
    });

    const totalRevenue = payments.reduce((sum, item) => sum + (item.amountLkr || 0), 0);
    const totalTutorCut = payments.reduce((sum, item) => sum + (item.tutorCutLkr || 0), 0);
    const totalPlatformCut = payments.reduce((sum, item) => sum + (item.platformCutLkr || 0), 0);

    res.json({
      success: true,
      data: {
        range,
        amountFilter: amountFilter.label,
        summary: {
          totalPayments: payments.length,
          totalRevenue,
          totalTutorCut,
          totalPlatformCut,
          avgPayment: payments.length ? Math.round(totalRevenue / payments.length) : 0,
        },
        traffic: trafficSeries,
        payments: paymentSeries,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getAdminPaymentRecords = async (req, res, next) => {
  try {
    const range = normalizeRange(req.query?.range);
    const amountFilter = normalizeAmountFilter(req.query?.amount);
    const page = Math.max(1, Number(req.query?.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query?.limit || 20)));

    const bucketCount = range === 'yearly'
      ? Number(req.query?.years || 5)
      : range === 'daily'
        ? Number(req.query?.days || 7)
        : Number(req.query?.months || 6);
    const selectedDate = parseFilterDate(req.query?.date);
    const buckets = buildDateBuckets(range, bucketCount, selectedDate);
    const startDate = buckets[0]?.start || new Date();
    const endDate = buckets[buckets.length - 1]?.end || new Date();

    const query = {
      paidAt: { $gte: startDate, $lte: endDate },
    };

    if (amountFilter.min !== null) query.amountLkr = { ...query.amountLkr, $gte: amountFilter.min };
    if (amountFilter.max !== null) query.amountLkr = { ...query.amountLkr, $lte: amountFilter.max };

    const [rows, total] = await Promise.all([
      Payment.find(query)
        .sort({ paidAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Payment.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: {
        payments: rows,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.downloadAdminAnalyticsReport = async (req, res, next) => {
  try {
    const range = normalizeRange(req.query?.range);
    const bucketCount = range === 'yearly'
      ? Number(req.query?.years || 5)
      : range === 'daily'
        ? Number(req.query?.days || 7)
        : Number(req.query?.months || 6);
    const amountFilter = normalizeAmountFilter(req.query?.amount);
    const selectedDate = parseFilterDate(req.query?.date);

    const buckets = buildDateBuckets(range, bucketCount, selectedDate);
    const startDate = buckets[0]?.start || new Date();
    const endDate = buckets[buckets.length - 1]?.end || new Date();

    const paymentQuery = {
      paidAt: { $gte: startDate, $lte: endDate },
    };

    if (amountFilter.min !== null) paymentQuery.amountLkr = { ...paymentQuery.amountLkr, $gte: amountFilter.min };
    if (amountFilter.max !== null) paymentQuery.amountLkr = { ...paymentQuery.amountLkr, $lte: amountFilter.max };

    const payments = await Payment.find(paymentQuery).sort({ paidAt: -1 }).lean();

    const totalRevenue = payments.reduce((sum, item) => sum + (item.amountLkr || 0), 0);
    const totalTutorCut = payments.reduce((sum, item) => sum + (item.tutorCutLkr || 0), 0);
    const totalPlatformCut = payments.reduce((sum, item) => sum + (item.platformCutLkr || 0), 0);

    const fileName = `analytics-report-${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

    const doc = new PDFDocument({ margin: 40 });
    doc.pipe(res);

    doc.rect(doc.page.margins.left, doc.page.margins.top - 10, doc.page.width - doc.page.margins.left - doc.page.margins.right, 50)
      .fill('#111827');
    doc.fillColor('#FFFFFF').fontSize(18).text('StepUp Analytics Report', doc.page.margins.left + 12, doc.page.margins.top + 4);
    const dateLabel = selectedDate ? selectedDate.toLocaleDateString('en-US') : 'All';
    doc.fillColor('#D1D5DB').fontSize(10).text(`Range: ${range.toUpperCase()}  |  Filter: ${amountFilter.label}  |  Date: ${dateLabel}`, doc.page.margins.left + 12, doc.page.margins.top + 26);
    doc.moveDown(4);

    doc.fillColor('#111827').fontSize(12).text('Summary');
    doc.moveDown(0.4);
    doc.fontSize(11).text(`Total Revenue: LKR ${totalRevenue}`);
    doc.text(`Tutor Earnings (70%): LKR ${totalTutorCut}`);
    doc.text(`Platform Earnings (30%): LKR ${totalPlatformCut}`);
    doc.text(`Payments Count: ${payments.length}`);
    doc.moveDown(1);

    doc.fontSize(12).text('Payment History (Filtered)');
    doc.moveDown(0.4);
    payments.forEach((row) => {
      const dateLabel = row.paidAt ? new Date(row.paidAt).toLocaleDateString() : '-';
      doc.fontSize(10).fillColor('#111827').text(`${dateLabel}  |  ${row.userName || row.userEmail || 'User'}  |  ${row.classroomName || 'Classroom'}`);
      doc.fontSize(10).fillColor('#374151').text(`Amount: LKR ${row.amountLkr || 0}  |  Tutor: LKR ${row.tutorCutLkr || 0}  |  Platform: LKR ${row.platformCutLkr || 0}`);
      doc.moveDown(0.2);
    });

    doc.end();
  } catch (error) {
    next(error);
  }
};
