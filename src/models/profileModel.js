const { pool } = require('../config/database');

/**
 * Ensure the profiles table exists
 */
const initTable = async () => {
  const sql = `
    CREATE TABLE IF NOT EXISTS github_profiles (
      id            INT AUTO_INCREMENT PRIMARY KEY,
      username      VARCHAR(100) NOT NULL UNIQUE,
      name          VARCHAR(200),
      bio           TEXT,
      location      VARCHAR(200),
      company       VARCHAR(200),
      blog          VARCHAR(300),
      email         VARCHAR(200),
      avatar_url    VARCHAR(500),
      github_url    VARCHAR(300),

      public_repos  INT DEFAULT 0,
      public_gists  INT DEFAULT 0,
      followers     INT DEFAULT 0,
      following     INT DEFAULT 0,
      total_stars   INT DEFAULT 0,
      total_forks   INT DEFAULT 0,
      total_watchers INT DEFAULT 0,
      original_repos INT DEFAULT 0,
      forked_repos  INT DEFAULT 0,

      top_languages JSON,
      top_repos     JSON,
      account_age_days INT DEFAULT 0,
      activity_score   INT DEFAULT 0,

      account_created_at  DATETIME,
      profile_updated_at  DATETIME,
      analyzed_at         DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

      INDEX idx_username (username),
      INDEX idx_activity (activity_score DESC),
      INDEX idx_stars    (total_stars DESC)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  await pool.execute(sql);
};

/**
 * Upsert a profile (insert or update if username already exists)
 */
const upsertProfile = async (data) => {
  const sql = `
    INSERT INTO github_profiles
      (username, name, bio, location, company, blog, email, avatar_url, github_url,
       public_repos, public_gists, followers, following, total_stars, total_forks,
       total_watchers, original_repos, forked_repos, top_languages, top_repos,
       account_age_days, activity_score, account_created_at, profile_updated_at,
       analyzed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?,
            ?, ?, ?, ?, NOW())
    ON DUPLICATE KEY UPDATE
      name = VALUES(name), bio = VALUES(bio), location = VALUES(location),
      company = VALUES(company), blog = VALUES(blog), email = VALUES(email),
      avatar_url = VALUES(avatar_url), github_url = VALUES(github_url),
      public_repos = VALUES(public_repos), public_gists = VALUES(public_gists),
      followers = VALUES(followers), following = VALUES(following),
      total_stars = VALUES(total_stars), total_forks = VALUES(total_forks),
      total_watchers = VALUES(total_watchers), original_repos = VALUES(original_repos),
      forked_repos = VALUES(forked_repos), top_languages = VALUES(top_languages),
      top_repos = VALUES(top_repos), account_age_days = VALUES(account_age_days),
      activity_score = VALUES(activity_score),
      account_created_at = VALUES(account_created_at),
      profile_updated_at = VALUES(profile_updated_at),
      analyzed_at = NOW()
  `;

  const params = [
    data.username, data.name, data.bio, data.location, data.company,
    data.blog, data.email, data.avatar_url, data.github_url,
    data.public_repos, data.public_gists, data.followers, data.following,
    data.total_stars, data.total_forks, data.total_watchers,
    data.original_repos, data.forked_repos,
    data.top_languages, data.top_repos,
    data.account_age_days, data.activity_score,
    data.account_created_at ? new Date(data.account_created_at) : null,
    data.profile_updated_at ? new Date(data.profile_updated_at) : null
  ];

  const [result] = await pool.execute(sql, params);
  return result;
};

/**
 * Fetch all stored profiles with optional search & pagination
 */
const getAllProfiles = async ({ search, page = 1, limit = 20, sort = 'analyzed_at' }) => {
  const allowedSorts = ['analyzed_at', 'total_stars', 'followers', 'activity_score', 'username'];
  const sortCol = allowedSorts.includes(sort) ? sort : 'analyzed_at';
  const offset = (page - 1) * limit;

  let where = '';
  const params = [];

  if (search) {
    where = 'WHERE username LIKE ? OR name LIKE ? OR location LIKE ?';
    const like = `%${search}%`;
    params.push(like, like, like);
  }

  const [rows] = await pool.execute(
    `SELECT * FROM github_profiles ${where} ORDER BY ${sortCol} DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM github_profiles ${where}`,
    params
  );

  return { profiles: rows, total, page, limit, totalPages: Math.ceil(total / limit) };
};

/**
 * Fetch a single profile by username
 */
const getProfileByUsername = async (username) => {
  const [rows] = await pool.execute(
    'SELECT * FROM github_profiles WHERE username = ?',
    [username]
  );
  return rows[0] || null;
};

/**
 * Delete a profile
 */
const deleteProfile = async (username) => {
  const [result] = await pool.execute(
    'DELETE FROM github_profiles WHERE username = ?',
    [username]
  );
  return result.affectedRows > 0;
};

module.exports = { initTable, upsertProfile, getAllProfiles, getProfileByUsername, deleteProfile };