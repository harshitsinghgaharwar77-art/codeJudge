const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const Submission = require('../../models/Submission');
const Question = require('../../models/Question');
const Contest = require('../../models/Contest');
const executionQueue = require('../../queue');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const CODES_DIR = path.join(__dirname, '../../../codes');

const submitCode = asyncHandler(async (req, res) => {
  const { questionId, contestId, language, code } = req.body || {};

  if (typeof code !== 'string' || code.length === 0) {
    throw new ErrorResponse('code is required', 400);
  }

  if (!mongoose.Types.ObjectId.isValid(questionId)) {
    throw new ErrorResponse('Invalid question ID', 400);
  }

  const question = await Question.findById(questionId);
  if (!question) {
    throw new ErrorResponse('Question not found', 404);
  }

  if (contestId !== undefined && contestId !== null && contestId !== '') {
    if (!mongoose.Types.ObjectId.isValid(contestId)) {
      throw new ErrorResponse('Invalid contest ID', 400);
    }
    const contestExists = await Contest.exists({ _id: contestId });
    if (!contestExists) {
      throw new ErrorResponse('Contest not found', 404);
    }
  }

  const jobId = uuidv4();
  await fs.promises.mkdir(CODES_DIR, { recursive: true });

  const filePath = path.join(CODES_DIR, `${jobId}.cpp`);
  await fs.promises.writeFile(filePath, code, 'utf8');

  const normalizedContestId = contestId || undefined;

  const submission = await Submission.create({
    userId: req.user.id,
    questionId,
    contestId: normalizedContestId,
    language: language || 'cpp',
    code,
    status: 'pending',
    filePath,
  });

  if (normalizedContestId) {
    await Contest.findOneAndUpdate(
      { _id: normalizedContestId, 'participants.user': req.user.id },
      { $push: { 'participants.$.submissions': submission._id } }
    );
  }

  await executionQueue.add({
    submissionId: submission._id.toString(),
    filePath,
    questionId: questionId.toString(),
    contestId: normalizedContestId ? normalizedContestId.toString() : null,
  });

  return res.status(201).json({
    success: true,
    submissionId: submission._id,
    status: 'pending',
  });
});

const getSubmissionStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid submission ID', 400);
  }

  const submission = await Submission.findById(id);
  if (!submission) {
    throw new ErrorResponse('Submission not found', 404);
  }

  if (
    submission.userId &&
    submission.userId.toString() !== req.user.id &&
    req.user.role !== 'admin'
  ) {
    throw new ErrorResponse('Forbidden: cannot access this submission', 403);
  }

  return res.status(200).json({
    success: true,
    submission,
  });
});

const getUserSubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ userId: req.user.id })
    .populate('questionId', 'title difficulty')
    .populate('contestId', 'title')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    submissions,
  });
});

module.exports = {
  submitCode,
  getSubmissionStatus,
  getUserSubmissions,
};
