const mongoose = require('mongoose');
const Question = require('../../models/Question');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const getAllQuestions = asyncHandler(async (req, res) => {
  const questions = await Question.find()
    .select('-solutionFile -inputFile')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    questions,
  });
});

const getQuestionById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid question ID', 400);
  }

  const question = await Question.findById(id).select('-solutionFile -inputFile');
  if (!question) {
    throw new ErrorResponse('Question not found', 404);
  }

  return res.status(200).json({
    success: true,
    question,
  });
});

module.exports = {
  getAllQuestions,
  getQuestionById,
};
