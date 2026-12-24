const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    questionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
    },
    contestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contest',
    },
    verdict: {
      type: String,
      default: '',
    },
    language: {
      type: String,
      default: 'cpp',
    },
    code: {
      type: String,
      required: true,
    },
    input: {
      type: String,
      default: '',
    },
    output: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['pending', 'running', 'success', 'error'],
      default: 'pending',
    },
    error: {
      type: String,
      default: '',
    },
    filePath: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Submission', submissionSchema);
