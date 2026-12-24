const express = require('express');
const {
  googleLogin,
  googleAuthCallback,
} = require('../../controllers/admin/profile');

const router = express.Router();

router.get('/google', googleLogin);
router.get('/google/callback', googleAuthCallback);

module.exports = router;
