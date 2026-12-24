const express = require('express');

const authRoutes = require('./auth');
const profileRoutes = require('./profile');
const questionsRoutes = require('./questions');
const contestRoutes = require('./contest');
const submissionRoutes = require('./submission');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/questions', questionsRoutes);
router.use('/contest', contestRoutes);
router.use('/submission', submissionRoutes);

module.exports = router;
