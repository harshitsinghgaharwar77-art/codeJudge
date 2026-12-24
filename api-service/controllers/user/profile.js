const User = require('../../models/User');
const generateJWT = require('../../config/generateJWT');
const getGoogleAuthUrl = require('../../config/getGoogleAuthUrl');
const getGoogleAuthToken = require('../../config/getGoogleAuthToken');
const asyncHandler = require('../../middlewares/asyncHandler');
const ErrorResponse = require('../../utils/ErrorResponse');

const googleLogin = (req, res) => {
  const url = getGoogleAuthUrl(process.env.GOOGLE_REDIRECT_URI);
  return res.redirect(url);
};

const googleAuthCallback = asyncHandler(async (req, res) => {
  const { code } = req.query;
  if (!code) {
    throw new ErrorResponse('Authorization code is required', 400);
  }

  const { user: googleUser } = await getGoogleAuthToken(
    code,
    process.env.GOOGLE_REDIRECT_URI
  );
  if (!googleUser || !googleUser.email) {
    throw new ErrorResponse('Failed to fetch Google account profile', 400);
  }

  let user = await User.findOne({ email: googleUser.email });
  if (!user) {
    user = await User.create({
      name: googleUser.name || googleUser.email,
      email: googleUser.email,
      picture: googleUser.picture || '',
      googleId: googleUser.id || '',
    });
  } else {
    let changed = false;
    if (!user.googleId && googleUser.id) {
      user.googleId = googleUser.id;
      changed = true;
    }
    if (!user.picture && googleUser.picture) {
      user.picture = googleUser.picture;
      changed = true;
    }
    if (changed) {
      await user.save();
    }
  }

  const token = generateJWT(user._id.toString(), 'user');

  return res.status(200).json({
    success: true,
    token,
    user,
  });
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate(
    'solvedQuestions',
    'title difficulty'
  );
  if (!user) {
    throw new ErrorResponse('User not found', 404);
  }

  return res.status(200).json({
    success: true,
    user,
  });
});

const getSolvedQuestions = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select('solvedQuestions')
    .populate('solvedQuestions', '-solutionFile -inputFile');

  if (!user) {
    throw new ErrorResponse('User not found', 404);
  }

  return res.status(200).json({
    success: true,
    solvedQuestions: user.solvedQuestions,
  });
});

module.exports = {
  googleLogin,
  googleAuthCallback,
  getProfile,
  getSolvedQuestions,
};
