const express = require('express');
const authController = require('../controllers/authController');
const axios = require('axios');

const router = express.Router();

router.get('/login', authController.login);
router.post('/callback', authController.callback);
router.post('/refresh', authController.refreshToken);

// Debug: Check what scopes Spotify actually granted to the current token
router.get('/token-info', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const resp = await axios.get('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${token}` }
    });
    // Spotify returns granted scopes in the x-spotify-granted-scopes response header
    const grantedScopes = resp.headers['x-spotify-granted-scopes'] || 'not-returned';
    res.json({ user: resp.data.id, display_name: resp.data.display_name, granted_scopes: grantedScopes });
  } catch (err) {
    res.status(err.response?.status || 500).json({ error: err.response?.data || err.message });
  }
});

module.exports = router;
