const express = require('express');
const { authenticate, requireAdmin } = require('../../middlewares/authenticate');
const { getProfile, updateProfile } = require('../../controllers/admin/profile');

const router = express.Router();

router.use(authenticate, requireAdmin);

router.get('/', getProfile);
router.put('/', updateProfile);

module.exports = router;
