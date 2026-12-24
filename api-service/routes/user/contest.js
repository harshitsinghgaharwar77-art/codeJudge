const express = require('express');
const { authenticate } = require('../../middlewares/authenticate');
const {
  getAllContests,
  joinContest,
  getContestLeaderboard,
  getActiveContestDetails,
} = require('../../controllers/user/contest');

const router = express.Router();

router.get('/', getAllContests);
router.get('/active', getActiveContestDetails);
router.get('/:id/active', getActiveContestDetails);
router.get('/:id/leaderboard', getContestLeaderboard);
router.post('/:id/join', authenticate, joinContest);

module.exports = router;
