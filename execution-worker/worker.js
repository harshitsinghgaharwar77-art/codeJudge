require('dotenv').config();

const fs = require('fs');
const mongoose = require('mongoose');
const Queue = require('bull');

const Submission = require('./models/Submission');
const Question = require('./models/Question');
const User = require('./models/User');
const Contest = require('./models/Contest');
const executeCpp = require('./executeCpp');

const executionQueue = new Queue('code-execution', {
  redis: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
  },
});

executionQueue.on('error', (err) => {
  console.error('Queue error:', err);
});

const normalizeOutput = (text) => String(text || '').replace(/\r\n/g, '\n').trim();

const mapErrorToVerdict = (err) => {
  if (err.errorType === 'TLE' || err.killed || err.code === 124) {
    return 'Time Limit Exceeded';
  }
  if (err.errorType === 'CE') {
    return 'Compilation Error';
  }
  return 'Runtime Error';
};

async function updateContestParticipant(contestId, userId, questionId, submissionId, isAccepted) {
  const alreadySolvedInContest =
    isAccepted &&
    Boolean(
      await Submission.exists({
        _id: { $ne: submissionId },
        userId,
        contestId,
        questionId,
        verdict: 'Accepted',
      })
    );

  const scoreDelta = isAccepted && !alreadySolvedInContest ? 1 : 0;

  const updated = await Contest.findOneAndUpdate(
    { _id: contestId, 'participants.user': userId },
    {
      $addToSet: { 'participants.$.submissions': submissionId },
      ...(scoreDelta > 0 ? { $inc: { 'participants.$.score': scoreDelta } } : {}),
    },
    { new: true }
  );

  if (!updated) {
    await Contest.findByIdAndUpdate(contestId, {
      $push: {
        participants: {
          user: userId,
          score: scoreDelta,
          submissions: [submissionId],
        },
      },
    });
  }
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Worker connected to MongoDB');

    executionQueue.process(async (job) => {
      const { submissionId, filePath, input } = job.data;

      const submission = await Submission.findById(submissionId);
      if (!submission) {
        throw new Error(`Submission not found: ${submissionId}`);
      }

      submission.status = 'running';
      await submission.save();

      const questionId = job.data.questionId || submission.questionId;
      const contestId = job.data.contestId || submission.contestId;
      const userId = submission.userId;

      try {
        let question = null;
        if (questionId) {
          question = await Question.findById(questionId);
          if (!question) {
            throw new Error(`Question not found: ${questionId}`);
          }
        }

        const rawOutput = await executeCpp(
          filePath,
          question ? question.inputFile : '',
          input
        );
        const actualOutput = normalizeOutput(rawOutput);

        if (question && question.solutionFile) {
          const expectedRaw = await fs.promises.readFile(question.solutionFile, 'utf8');
          const expectedOutput = normalizeOutput(expectedRaw);

          submission.status = 'success';
          submission.output = actualOutput;
          submission.error = '';
          submission.verdict =
            actualOutput === expectedOutput ? 'Accepted' : 'Wrong Answer';
        } else {
          submission.status = 'success';
          submission.output = rawOutput;
          submission.error = '';
        }

        await submission.save();

        const isAccepted = submission.verdict === 'Accepted';
        if (isAccepted && userId && questionId) {
          await User.findByIdAndUpdate(userId, {
            $addToSet: { solvedQuestions: questionId },
          });
        }

        if (contestId && userId) {
          await updateContestParticipant(
            contestId,
            userId,
            questionId,
            submission._id,
            isAccepted
          );
        }

        console.log(
          `Submission ${submissionId} finished: ${submission.verdict || 'success'}`
        );
      } catch (err) {
        submission.status = 'error';
        submission.verdict = mapErrorToVerdict(err);
        submission.error = err.message;
        await submission.save();

        if (contestId && userId) {
          await updateContestParticipant(
            contestId,
            userId,
            questionId,
            submission._id,
            false
          );
        }

        console.error(
          `Submission ${submissionId} failed (${submission.verdict}):`,
          err.message
        );
      }
    });

    console.log('Worker listening on queue: code-execution');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
