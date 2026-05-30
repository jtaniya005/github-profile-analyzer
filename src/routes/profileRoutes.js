const express = require('express');
const router = express.Router();
const {
  analyzeAndStore,
  listProfiles,
  getProfile,
  refreshProfile,
  removeProfile
} = require('../controllers/profileController');

// POST   /api/profiles/analyze       — analyze & store a GitHub profile
router.post('/analyze', analyzeAndStore);

// GET    /api/profiles               — list all stored profiles
router.get('/', listProfiles);

// GET    /api/profiles/:username     — get one stored profile
router.get('/:username', getProfile);

// PUT    /api/profiles/:username/refresh  — re-fetch from GitHub and update
router.put('/:username/refresh', refreshProfile);

// DELETE /api/profiles/:username     — remove a stored profile
router.delete('/:username', removeProfile);

module.exports = router;