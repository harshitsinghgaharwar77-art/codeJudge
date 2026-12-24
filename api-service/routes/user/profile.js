const express = require('express');
const { authenticate } = require('../../middlewares/authenticate');
const {
  getProfile,
  getSolvedQuestions,
} = require('../../controllers/user/profile');

const router = express.Router();

router.use(authenticate);

router.get('/', getProfile);
router.get('/solved', getSolvedQuestions);

module.exports = router;
