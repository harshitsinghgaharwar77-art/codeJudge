const express = require('express');

const authRoutes = require('./auth');
const profileRoutes = require('./profile');
const questionRoutes = require('./question');
const contestRoutes = require('./contest');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/question', questionRoutes);
router.use('/contest', contestRoutes);

module.exports = router;
