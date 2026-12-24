const Admin = require('../../models/Admin');
const generateJWT = require('../../config/generateJWT');
const getGoogleAuthUrl = require('../../config/getGoogleAuthUrl');
const getGoogleAuthToken = require('../../config/getGoogleAuthToken');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const getAdminRedirectUri = () =>
  process.env.GOOGLE_ADMIN_REDIRECT_URI || process.env.GOOGLE_REDIRECT_URI;

const googleLogin = (req, res) => {
  const url = getGoogleAuthUrl(getAdminRedirectUri());
  return res.redirect(url);
};

const googleAuthCallback = asyncHandler(async (req, res) => {
  const { code } = req.query;
  if (!code) {
    throw new ErrorResponse('Authorization code is required', 400);
  }

  const { user: googleUser } = await getGoogleAuthToken(code, getAdminRedirectUri());
  if (!googleUser || !googleUser.email) {
    throw new ErrorResponse('Failed to fetch Google account profile', 400);
  }

  let admin = await Admin.findOne({ email: googleUser.email });
  if (!admin) {
    admin = await Admin.create({
      name: googleUser.name || googleUser.email,
      email: googleUser.email,
      picture: googleUser.picture || '',
      googleId: googleUser.id || '',
      role: 'admin',
    });
  } else {
    let changed = false;
    if (!admin.googleId && googleUser.id) {
      admin.googleId = googleUser.id;
      changed = true;
    }
    if (!admin.picture && googleUser.picture) {
      admin.picture = googleUser.picture;
      changed = true;
    }
    if (changed) {
      await admin.save();
    }
  }

  const token = generateJWT(admin._id.toString(), admin.role);

  return res.status(200).json({
    success: true,
    token,
    admin,
  });
});

const getProfile = asyncHandler(async (req, res) => {
  const admin = await Admin.findById(req.user.id);
  if (!admin) {
    throw new ErrorResponse('Admin not found', 404);
  }

  return res.status(200).json({
    success: true,
    admin,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, picture } = req.body || {};
  const updates = {};

  if (name !== undefined) updates.name = name;
  if (picture !== undefined) updates.picture = picture;

  if (Object.keys(updates).length === 0) {
    throw new ErrorResponse('No valid profile fields provided for update', 400);
  }

  const admin = await Admin.findByIdAndUpdate(req.user.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!admin) {
    throw new ErrorResponse('Admin not found', 404);
  }

  return res.status(200).json({
    success: true,
    admin,
  });
});

module.exports = {
  googleLogin,
  googleAuthCallback,
  getProfile,
  updateProfile,
};
