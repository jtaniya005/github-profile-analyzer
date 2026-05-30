const { analyzeProfile } = require('../services/githubService');
const {
  upsertProfile,
  getAllProfiles,
  getProfileByUsername,
  deleteProfile
} = require('../models/profileModel');

/**
 * POST /api/profiles/analyze
 * Fetch GitHub data, analyze it, and store in DB
 */
const analyzeAndStore = async (req, res, next) => {
  try {
    const { username } = req.body;

    if (!username || typeof username !== 'string') {
      return res.status(400).json({ error: 'username is required' });
    }

    const sanitized = username.trim().toLowerCase();
    if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(sanitized)) {
      return res.status(400).json({ error: 'Invalid GitHub username format' });
    }

    const insights = await analyzeProfile(sanitized);
    await upsertProfile(insights);

    return res.status(201).json({
      message: `Profile for "${sanitized}" analyzed and stored successfully`,
      data: insights
    });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ error: 'GitHub user not found' });
    }
    if (error.response?.status === 403) {
      return res.status(429).json({ error: 'GitHub API rate limit exceeded. Add a GITHUB_TOKEN to increase limits.' });
    }
    next(error);
  }
};

/**
 * GET /api/profiles
 * List all stored profiles (with pagination, search, sort)
 */
const listProfiles = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20, sort } = req.query;

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));

    const result = await getAllProfiles({
      search,
      page: parsedPage,
      limit: parsedLimit,
      sort
    });

    return res.json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/profiles/:username
 * Get a single stored profile
 */
const getProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    const profile = await getProfileByUsername(username.toLowerCase());

    if (!profile) {
      return res.status(404).json({
        error: `Profile for "${username}" not found. Use POST /api/profiles/analyze to fetch it.`
      });
    }

    return res.json({ data: profile });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/profiles/:username/refresh
 * Re-fetch and update an existing profile from GitHub
 */
const refreshProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    const existing = await getProfileByUsername(username.toLowerCase());

    if (!existing) {
      return res.status(404).json({ error: `Profile "${username}" not found. Analyze it first.` });
    }

    const insights = await analyzeProfile(username.toLowerCase());
    await upsertProfile(insights);

    return res.json({
      message: `Profile for "${username}" refreshed successfully`,
      data: insights
    });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ error: 'GitHub user not found' });
    }
    next(error);
  }
};

/**
 * DELETE /api/profiles/:username
 * Remove a stored profile
 */
const removeProfile = async (req, res, next) => {
  try {
    const { username } = req.params;
    const deleted = await deleteProfile(username.toLowerCase());

    if (!deleted) {
      return res.status(404).json({ error: `Profile "${username}" not found` });
    }

    return res.json({ message: `Profile for "${username}" deleted successfully` });
  } catch (error) {
    next(error);
  }
};

module.exports = { analyzeAndStore, listProfiles, getProfile, refreshProfile, removeProfile };