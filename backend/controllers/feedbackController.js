const mongoose = require('mongoose');
const Feedback = require('../models/Feedback');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFeedbackFilter = ({ subject, search }) => {
  const filter = {};

  if (typeof subject === 'string' && subject.trim() && subject.trim().toLowerCase() !== 'all') {
    filter.subject = subject.trim();
  }

  if (typeof search === 'string' && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { studentName: regex },
      { subject: regex },
      { comments: regex }
    ];
  }

  return filter;
};

const validateFeedbackPayload = (body) => {
  const errors = [];
  const studentName = typeof body?.studentName === 'string' ? body.studentName.trim() : '';
  const subject = typeof body?.subject === 'string' ? body.subject.trim() : '';
  const comments = typeof body?.comments === 'string' ? body.comments.trim() : '';
  const rawRating = body?.rating;
  const rating = typeof rawRating === 'number' ? rawRating : Number(rawRating);

  if (!studentName) {
    errors.push({ field: 'studentName', message: 'Student name is required.' });
  } else if (studentName.length < 2 || studentName.length > 80) {
    errors.push({ field: 'studentName', message: 'Student name must be between 2 and 80 characters.' });
  }

  if (!subject) {
    errors.push({ field: 'subject', message: 'Subject is required.' });
  } else if (subject.length < 2 || subject.length > 100) {
    errors.push({ field: 'subject', message: 'Subject must be between 2 and 100 characters.' });
  }

  if (rawRating === undefined || rawRating === null || rawRating === '') {
    errors.push({ field: 'rating', message: 'Rating is required.' });
  } else if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.push({ field: 'rating', message: 'Rating must be an integer between 1 and 5.' });
  }

  if (!comments) {
    errors.push({ field: 'comments', message: 'Comments are required.' });
  } else if (comments.length < 5 || comments.length > 1000) {
    errors.push({ field: 'comments', message: 'Comments must be between 5 and 1000 characters.' });
  }

  return {
    errors,
    sanitized: { studentName, subject, rating, comments }
  };
};

/**
 * GET /api/feedback
 * Retrieve all feedback records, optionally filtered by subject and/or search query.
 */
const getAllFeedback = async (req, res, next) => {
  try {
    const filter = buildFeedbackFilter(req.query);
    const feedbackList = await Feedback.find(filter).sort({ createdAt: -1 }).lean();

    res.status(200).json({
      success: true,
      count: feedbackList.length,
      data: feedbackList
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/feedback/stats
 * Calculate total feedback count, average rating, and 5-star breakdown using MongoDB aggregation.
 */
const getFeedbackStats = async (req, res, next) => {
  try {
    const matchFilter = buildFeedbackFilter(req.query);
    const pipeline = [];

    if (Object.keys(matchFilter).length > 0) {
      pipeline.push({ $match: matchFilter });
    }

    pipeline.push({
      $group: {
        _id: null,
        totalFeedback: { $sum: 1 },
        averageRating: { $avg: '$rating' },
        subjects: { $addToSet: '$subject' },
        star5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
        star4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
        star3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
        star2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
        star1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } }
      }
    });

    const [summary] = await Feedback.aggregate(pipeline);

    const distinctSubjects = await Feedback.distinct('subject');
    distinctSubjects.sort((a, b) => a.localeCompare(b));

    if (!summary) {
      return res.status(200).json({
        success: true,
        data: {
          totalFeedback: 0,
          averageRating: 0,
          subjectsCount: 0,
          availableSubjects: distinctSubjects,
          ratingSummary: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        totalFeedback: summary.totalFeedback,
        averageRating: Number(summary.averageRating.toFixed(1)),
        subjectsCount: summary.subjects.length,
        availableSubjects: distinctSubjects,
        ratingSummary: {
          5: summary.star5,
          4: summary.star4,
          3: summary.star3,
          2: summary.star2,
          1: summary.star1
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/feedback/:id
 * Retrieve a single feedback document by MongoDB ObjectId.
 */
const getFeedbackById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid feedback ID format.'
      });
    }

    const feedback = await Feedback.findById(id).lean();
    if (!feedback) {
      return res.status(404).json({
        success: false,
        message: 'Feedback record not found.'
      });
    }

    res.status(200).json({
      success: true,
      data: feedback
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/feedback
 * Validate input and persist a new student feedback document in MongoDB.
 */
const createFeedback = async (req, res, next) => {
  try {
    const { errors, sanitized } = validateFeedbackPayload(req.body);

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0].message,
        errors
      });
    }

    const created = await Feedback.create(sanitized);

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully.',
      data: created
    });
  } catch (err) {
    if (err.name === 'ValidationError') {
      const validationErrors = Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message
      }));
      return res.status(400).json({
        success: false,
        message: validationErrors[0]?.message || 'Validation failed.',
        errors: validationErrors
      });
    }
    next(err);
  }
};

module.exports = {
  getAllFeedback,
  getFeedbackStats,
  getFeedbackById,
  createFeedback
};
