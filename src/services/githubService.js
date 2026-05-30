const axios = require('axios');
require('dotenv').config();

const GITHUB_API_BASE = 'https://api.github.com';

const githubApi = axios.create({
  baseURL: GITHUB_API_BASE,
  headers: {
    Accept: 'application/vnd.github.v3+json',
    ...(process.env.GITHUB_TOKEN && {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`
    })
  },
  timeout: 10000
});

/**
 * Fetch core user profile data
 */
const fetchUserProfile = async (username) => {
  const { data } = await githubApi.get(`/users/${username}`);
  return data;
};

/**
 * Fetch all public repos (paginated)
 */
const fetchUserRepos = async (username) => {
  let repos = [];
  let page = 1;
  while (true) {
    const { data } = await githubApi.get(`/users/${username}/repos`, {
      params: { per_page: 100, page, sort: 'updated' }
    });
    repos = repos.concat(data);
    if (data.length < 100) break;
    page++;
  }
  return repos;
};

/**
 * Derive rich insights from raw GitHub data
 */
const analyzeProfile = async (username) => {
  const [user, repos] = await Promise.all([
    fetchUserProfile(username),
    fetchUserRepos(username)
  ]);

  // Language distribution
  const languageCount = {};
  repos.forEach((repo) => {
    if (repo.language) {
      languageCount[repo.language] = (languageCount[repo.language] || 0) + 1;
    }
  });

  const topLanguages = Object.entries(languageCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([lang, count]) => ({ language: lang, repo_count: count }));

  // Aggregate stats
  const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);
  const totalWatchers = repos.reduce((sum, r) => sum + r.watchers_count, 0);
  const forkedRepos = repos.filter((r) => r.fork).length;
  const originalRepos = repos.length - forkedRepos;

  // Top 5 repos by stars
  const topRepos = repos
    .filter((r) => !r.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 5)
    .map((r) => ({
      name: r.name,
      stars: r.stargazers_count,
      forks: r.forks_count,
      language: r.language,
      url: r.html_url,
      description: r.description
    }));

  // Account age in days
  const accountCreated = new Date(user.created_at);
  const accountAgeDays = Math.floor(
    (Date.now() - accountCreated.getTime()) / (1000 * 60 * 60 * 24)
  );

  // Activity score (simple heuristic)
  const activityScore = Math.min(
    100,
    Math.round(
      (totalStars * 2 + totalForks * 3 + user.followers * 1.5 + originalRepos) /
        10
    )
  );

  return {
    // Basic info
    username: user.login,
    name: user.name,
    bio: user.bio,
    location: user.location,
    company: user.company,
    blog: user.blog,
    email: user.email,
    avatar_url: user.avatar_url,
    github_url: user.html_url,

    // Counts
    public_repos: user.public_repos,
    public_gists: user.public_gists,
    followers: user.followers,
    following: user.following,
    total_stars: totalStars,
    total_forks: totalForks,
    total_watchers: totalWatchers,
    original_repos: originalRepos,
    forked_repos: forkedRepos,

    // Enriched
    top_languages: JSON.stringify(topLanguages),
    top_repos: JSON.stringify(topRepos),
    account_age_days: accountAgeDays,
    activity_score: activityScore,
    account_created_at: user.created_at,
    profile_updated_at: user.updated_at
  };
};

module.exports = { analyzeProfile };