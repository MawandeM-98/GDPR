const Consent = require('../models/Consent');

// GET /api/consents?category=marketing&granted=true&limit=50
exports.getConsents = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.granted === 'true' || req.query.granted === 'false') {
      filter.granted = req.query.granted === 'true';
    }

    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);

    const consents = await Consent.find(filter).sort({ recordedAt: -1 }).limit(limit);
    res.json(consents);
  } catch (err) {
    next(err);
  }
};

// GET /api/consents/summary  ->  { marketing: { granted, withdrawn }, ... }
exports.getSummary = async (req, res, next) => {
  try {
    const rows = await Consent.aggregate([
      {
        $group: {
          _id: { category: '$category', granted: '$granted' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = {};
    Consent.CATEGORIES.forEach((c) => {
      summary[c] = { granted: 0, withdrawn: 0 };
    });

    rows.forEach((row) => {
      const bucket = summary[row._id.category];
      if (bucket) {
        bucket[row._id.granted ? 'granted' : 'withdrawn'] = row.count;
      }
    });

    res.json(summary);
  } catch (err) {
    next(err);
  }
};

// POST /api/consents  { subjectEmail, category, granted }
// Creates the record, or updates it if that person already has one for the category
exports.upsertConsent = async (req, res, next) => {
  try {
    const { subjectEmail, category, granted } = req.body;

    if (!subjectEmail || typeof granted !== 'boolean' || !Consent.CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: `Provide subjectEmail, granted (true/false) and category (${Consent.CATEGORIES.join(', ')})`,
      });
    }

    const doc = await Consent.findOneAndUpdate(
      { subjectEmail: subjectEmail.toLowerCase(), category },
      { granted, recordedAt: new Date() },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.status(201).json(doc);
  } catch (err) {
    next(err);
  }
};