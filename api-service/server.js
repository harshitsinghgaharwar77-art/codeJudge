require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');

const Submission = require('./models/Submission');
const executionQueue = require('./queue');
const routes = require('./routes');
const errorHandler = require('./middlewares/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;
const CODES_DIR = path.join(__dirname, '../codes');

app.use(cors());
app.use(express.json());

app.post('/api/submit', async (req, res) => {
  try {
    const { language, code, input } = req.body || {};

    if (typeof code !== 'string' || code.length === 0) {
      return res.status(400).json({ error: 'code is required' });
    }

    const jobId = uuidv4();
    await fs.promises.mkdir(CODES_DIR, { recursive: true });

    const filePath = path.join(CODES_DIR, `${jobId}.cpp`);
    await fs.promises.writeFile(filePath, code, 'utf8');

    const submission = await Submission.create({
      language,
      code,
      input,
      status: 'pending',
      filePath,
    });

    await executionQueue.add({
      submissionId: submission._id.toString(),
      filePath,
      input: submission.input,
    });

    return res.status(201).json({
      submissionId: submission._id,
      status: 'pending',
    });
  } catch (err) {
    console.error('Error submitting code:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/status/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid submission ID' });
    }

    const submission = await Submission.findById(id);

    if (!submission) {
      return res.status(404).json({ error: 'Submission not found' });
    }

    return res.json(submission);
  } catch (err) {
    console.error('Error fetching submission status:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.use('/api', routes);

app.use(errorHandler);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`API service listening on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });
