const fs = require('fs');
const mongoose = require('mongoose');
const Question = require('../../models/Question');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const cleanupFiles = async (filePaths) => {
  await Promise.all(
    filePaths
      .filter(Boolean)
      .map((filePath) =>
        fs.promises.unlink(filePath).catch((err) => {
          if (err.code !== 'ENOENT') {
            console.error(`Failed to remove file ${filePath}:`, err);
          }
        })
      )
  );
};

const addQuestion = asyncHandler(async (req, res) => {
  const { title, description, difficulty } = req.body || {};
  const inputFile =
    req.files && req.files.input_file && req.files.input_file[0]
      ? req.files.input_file[0].path
      : '';
  const solutionFile =
    req.files && req.files.solution_file && req.files.solution_file[0]
      ? req.files.solution_file[0].path
      : '';

  try {
    const question = await Question.create({
      title,
      description,
      difficulty,
      inputFile,
      solutionFile,
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      question,
    });
  } catch (err) {
    await cleanupFiles([inputFile, solutionFile]);
    throw err;
  }
});

const getAllQuestions = asyncHandler(async (req, res) => {
  const questions = await Question.find()
    .populate('createdBy', 'name email')
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    questions,
  });
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid question ID', 400);
  }

  const question = await Question.findByIdAndDelete(id);
  if (!question) {
    throw new ErrorResponse('Question not found', 404);
  }

  await cleanupFiles([question.inputFile, question.solutionFile]);

  return res.status(200).json({
    success: true,
    message: 'Question deleted',
    question,
  });
});

module.exports = {
  addQuestion,
  getAllQuestions,
  deleteQuestion,
};
