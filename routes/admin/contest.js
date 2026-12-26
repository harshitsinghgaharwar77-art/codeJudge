const express = require("express");
const router = express.Router();
const {
  checkAuthorizationHeaders,
  authenticateAdmin
} = require("../../middlewares/authenticate");
const { validateRequestBody } = require("../../middlewares/validateRequestBody");

const {
  createContest,
  addQuestionsToContest,
  getAllContests,
  getContestById,
  updateContest,
  deleteContest
} = require("../../controllers/admin/contest");

// Create new contest
router.post(
  "/create",
  checkAuthorizationHeaders,
  validateRequestBody,
  authenticateAdmin,
  createContest
);

// Get all contests (admin view)
router.get(
  "/",
  checkAuthorizationHeaders,
  validateRequestBody,
  authenticateAdmin,
  getAllContests
);

// Get contest by ID
router.get(
  "/:contest_id",
  checkAuthorizationHeaders,
  validateRequestBody,
  authenticateAdmin,
  getContestById
);

// Add questions to contest
router.post(
  "/:contest_id/questions",
  checkAuthorizationHeaders,
  validateRequestBody,
  authenticateAdmin,
  addQuestionsToContest
);

// Update contest
router.patch(
  "/:contest_id",
  checkAuthorizationHeaders,
  validateRequestBody,
  authenticateAdmin,
  updateContest
);

// Delete contest
router.delete(
  "/:contest_id",
  checkAuthorizationHeaders,
  validateRequestBody,
  authenticateAdmin,
  deleteContest
);

module.exports = router;
