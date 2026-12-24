const axios = require('axios');

async function getGoogleAuthToken(code, redirectUri = process.env.GOOGLE_REDIRECT_URI) {
  const tokenUrl = 'https://oauth2.googleapis.com/token';
  const values = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });

  const tokenResponse = await axios.post(tokenUrl, values.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
  });

  const { access_token, id_token } = tokenResponse.data;

  const userResponse = await axios.get(
    'https://www.googleapis.com/oauth2/v1/userinfo?alt=json',
    {
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    }
  );

  return {
    access_token,
    id_token,
    user: userResponse.data,
  };
}

module.exports = getGoogleAuthToken;
