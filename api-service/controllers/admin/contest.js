const mongoose = require('mongoose');
const Contest = require('../../models/Contest');
const Question = require('../../models/Question');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const parseDate = (value, fieldName) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ErrorResponse(`Invalid ${fieldName} date`, 400);
  }
  return date;
};

const createContest = asyncHandler(async (req, res) => {
  const { title, description, startTime, endTime, questions } = req.body || {};

  const startDate = parseDate(startTime, 'startTime');
  const endDate = parseDate(endTime, 'endTime');

  if (endDate <= startDate) {
    throw new ErrorResponse('endTime must be after startTime', 400);
  }

  const contest = await Contest.create({
    title,
    description,
    startTime: startDate,
    endTime: endDate,
    questions: Array.isArray(questions) ? questions : [],
    createdBy: req.user.id,
  });

  return res.status(201).json({
    success: true,
    contest,
  });
});

const getContests = asyncHandler(async (req, res) => {
  const contests = await Contest.find()
    .populate('questions', 'title difficulty')
    .populate('createdBy', 'name email')
    .sort({ startTime: -1 });

  return res.status(200).json({
    success: true,
    contests,
  });
});

const getContestById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid contest ID', 400);
  }

  const contest = await Contest.findById(id)
    .populate('questions')
    .populate('participants.user', 'name email picture')
    .populate('createdBy', 'name email');

  if (!contest) {
    throw new ErrorResponse('Contest not found', 404);
  }

  return res.status(200).json({
    success: true,
    contest,
  });
});

const updateContest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid contest ID', 400);
  }

  const contest = await Contest.findById(id);
  if (!contest) {
    throw new ErrorResponse('Contest not found', 404);
  }

  const { title, description, startTime, endTime, questions } = req.body || {};

  if (title !== undefined) contest.title = title;
  if (description !== undefined) contest.description = description;
  if (startTime !== undefined) contest.startTime = parseDate(startTime, 'startTime');
  if (endTime !== undefined) contest.endTime = parseDate(endTime, 'endTime');
  if (questions !== undefined) {
    if (!Array.isArray(questions)) {
      throw new ErrorResponse('questions must be an array of IDs', 400);
    }
    contest.questions = questions;
  }

  if (contest.endTime <= contest.startTime) {
    throw new ErrorResponse('endTime must be after startTime', 400);
  }

  await contest.save();

  return res.status(200).json({
    success: true,
    contest,
  });
});

const addQuestionToContest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { questionId } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid contest ID', 400);
  }
  if (!mongoose.Types.ObjectId.isValid(questionId)) {
    throw new ErrorResponse('Invalid question ID', 400);
  }

  const [contestExists, question] = await Promise.all([
    Contest.exists({ _id: id }),
    Question.findById(questionId),
  ]);

  if (!contestExists) {
    throw new ErrorResponse('Contest not found', 404);
  }
  if (!question) {
    throw new ErrorResponse('Question not found', 404);
  }

  const contest = await Contest.findByIdAndUpdate(
    id,
    { $addToSet: { questions: question._id } },
    { new: true }
  ).populate('questions', 'title difficulty');

  return res.status(200).json({
    success: true,
    contest,
  });
});

module.exports = {
  createContest,
  getContests,
  getContestById,
  updateContest,
  addQuestionToContest,
};
