const express = require('express');
const { authenticate, requireAdmin } = require('../../middlewares/authenticate');
const { uploadQuestionFiles } = require('../../config/multerUpload');
const validateRequestBody = require('../../middlewares/validateRequestBody');
const {
  addQuestion,
  getAllQuestions,
  deleteQuestion,
} = require('../../controllers/admin/question');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.post(
  '/',
  uploadQuestionFiles,
  validateRequestBody(['title', 'description', 'difficulty']),
  addQuestion
);
router.get('/', getAllQuestions);
router.delete('/:id', deleteQuestion);

module.exports = router;
