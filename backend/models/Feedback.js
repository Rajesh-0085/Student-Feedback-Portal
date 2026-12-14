const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    studentName: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Student name must be at least 2 characters long'],
      maxlength: [80, 'Student name cannot exceed 80 characters']
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      minlength: [2, 'Subject must be at least 2 characters long'],
      maxlength: [100, 'Subject cannot exceed 100 characters']
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number between 1 and 5'
      }
    },
    comments: {
      type: String,
      required: [true, 'Comments are required'],
      trim: true,
      minlength: [5, 'Comments must be at least 5 characters long'],
      maxlength: [1000, 'Comments cannot exceed 1000 characters']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    versionKey: false
  }
);

feedbackSchema.index({ subject: 1, createdAt: -1 });

module.exports = mongoose.model('Feedback', feedbackSchema);
