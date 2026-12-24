const mongoose = require('mongoose');
const Contest = require('../../models/Contest');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const getAllContests = asyncHandler(async (req, res) => {
  const contests = await Contest.find()
    .populate('questions', 'title difficulty')
    .select('-participants.submissions')
    .sort({ startTime: -1 });

  return res.status(200).json({
    success: true,
    contests,
  });
});

const joinContest = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid contest ID', 400);
  }

  const existingContest = await Contest.findById(id).populate(
    'questions',
    'title difficulty'
  );
  if (!existingContest) {
    throw new ErrorResponse('Contest not found', 404);
  }

  const alreadyJoined = existingContest.participants.some(
    (participant) => participant.user.toString() === req.user.id
  );
  if (alreadyJoined) {
    return res.status(200).json({
      success: true,
      message: 'Already joined contest',
      contest: existingContest,
    });
  }

  const updatedContest = await Contest.findOneAndUpdate(
    { _id: id, 'participants.user': { $ne: req.user.id } },
    {
      $push: {
        participants: {
          user: req.user.id,
          score: 0,
          submissions: [],
        },
      },
    },
    { new: true }
  ).populate('questions', 'title difficulty');

  return res.status(200).json({
    success: true,
    message: 'Joined contest successfully',
    contest: updatedContest || existingContest,
  });
});

const getContestLeaderboard = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ErrorResponse('Invalid contest ID', 400);
  }

  const contest = await Contest.findById(id).populate(
    'participants.user',
    'name email picture'
  );
  if (!contest) {
    throw new ErrorResponse('Contest not found', 404);
  }

  const sorted = [...contest.participants].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.submissions.length - b.submissions.length;
  });

  const leaderboard = sorted.map((entry, index) => ({
    rank: index + 1,
    user: entry.user,
    score: entry.score,
    submissionCount: entry.submissions.length,
  }));

  return res.status(200).json({
    success: true,
    contestId: contest._id,
    title: contest.title,
    leaderboard,
  });
});

const getActiveContestDetails = asyncHandler(async (req, res) => {
  const now = new Date();
  const { id } = req.params;

  if (id) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ErrorResponse('Invalid contest ID', 400);
    }

    const contest = await Contest.findById(id)
      .populate('questions', '-solutionFile -inputFile')
      .select('-participants.submissions');

    if (!contest) {
      throw new ErrorResponse('Contest not found', 404);
    }

    if (contest.startTime > now || contest.endTime < now) {
      throw new ErrorResponse('Contest is not currently active', 400);
    }

    return res.status(200).json({
      success: true,
      contest,
    });
  }

  const activeContests = await Contest.find({
    startTime: { $lte: now },
    endTime: { $gte: now },
  })
    .populate('questions', '-solutionFile -inputFile')
    .select('-participants.submissions')
    .sort({ startTime: 1 });

  return res.status(200).json({
    success: true,
    contests: activeContests,
  });
});

module.exports = {
  getAllContests,
  joinContest,
  getContestLeaderboard,
  getActiveContestDetails,
};
