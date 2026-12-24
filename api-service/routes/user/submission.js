const express = require('express');
const { authenticate } = require('../../middlewares/authenticate');
const validateRequestBody = require('../../middlewares/validateRequestBody');
const {
  submitCode,
  getSubmissionStatus,
  getUserSubmissions,
} = require('../../controllers/user/submission');

const router = express.Router();

router.use(authenticate);

router.post('/', validateRequestBody(['questionId', 'code']), submitCode);
router.get('/', getUserSubmissions);
router.get('/:id', getSubmissionStatus);

module.exports = router;
