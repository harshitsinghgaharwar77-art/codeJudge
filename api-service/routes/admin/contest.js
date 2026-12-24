const express = require('express');
const { authenticate, requireAdmin } = require('../../middlewares/authenticate');
const validateRequestBody = require('../../middlewares/validateRequestBody');
const {
  createContest,
  getContests,
  getContestById,
  updateContest,
  addQuestionToContest,
} = require('../../controllers/admin/contest');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.post(
  '/',
  validateRequestBody(['title', 'startTime', 'endTime']),
  createContest
);
router.get('/', getContests);
router.get('/:id', getContestById);
router.put('/:id', updateContest);
router.post(
  '/:id/questions',
  validateRequestBody(['questionId']),
  addQuestionToContest
);

module.exports = router;
