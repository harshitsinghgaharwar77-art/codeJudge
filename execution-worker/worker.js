require('dotenv').config();

const mongoose = require('mongoose');
const Queue = require('bull');

const Submission = require('./models/Submission');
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

      try {
        const output = await executeCpp(filePath, input);
        submission.status = 'success';
        submission.output = output;
        submission.error = '';
        await submission.save();
        console.log(`Submission ${submissionId} succeeded`);
      } catch (err) {
        submission.status = 'error';
        submission.error = err.message;
        await submission.save();
        console.error(`Submission ${submissionId} failed:`, err.message);
      }
    });

    console.log('Worker listening on queue: code-execution');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
