# GitHub Profile Analyzer API

A Node.js + Express + MySQL backend that fetches GitHub user profiles via the GitHub public API, computes rich insights, and stores them in a relational database.

---

## Features

| Feature | Description |
|---------|-------------|
| Analyze profile | Fetches all public data + repos for any GitHub username |
| Rich insights | Stars, forks, top languages, top repos, activity score, account age |
| MySQL storage | Full upsert — re-analyzing a profile updates the existing row |
| List profiles | Paginated list with search and sort |
| Single profile | Retrieve any stored profile by username |
| Refresh | Re-pull latest GitHub data for an existing profile |
| Delete | Remove a profile from the database |
| Rate limiting | 100 requests per 15 min per IP |
| Security | Helmet headers, CORS, input validation |

---

## Tech Stack

- **Runtime**: Node.js ≥ 18
- **Framework**: Express.js
- **Database**: MySQL 8 (via `mysql2`)
- **External API**: GitHub REST API v3

---

## Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/github-profile-analyzer.git
cd github-profile-analyzer
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:

```env
PORT=3000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=github_analyzer

# Strongly recommended — avoids GitHub's 60 req/hr unauthenticated limit
# Create at: https://github.com/settings/tokens  (no scopes needed)
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxx
```

### 4. Create the database & tables

```bash
npm run migrate
```

Or manually:

```bash
mysql -u root -p < schema.sql
```

### 5. Start the server

```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

---

## API Reference

### Base URL

```
http://localhost:3000
```

---

### `GET /health`

Health check.

**Response**
```json
{ "status": "OK", "timestamp": "2024-06-01T10:00:00.000Z" }
```

---

### `POST /api/profiles/analyze`

Fetch a GitHub profile, compute insights, and store in the database.

**Body**
```json
{ "username": "torvalds" }
```

**Response `201`**
```json
{
  "message": "Profile for \"torvalds\" analyzed and stored successfully",
  "data": {
    "username": "torvalds",
    "name": "Linus Torvalds",
    "public_repos": 8,
    "followers": 230000,
    "total_stars": 19000,
    "activity_score": 87,
    "top_languages": [{ "language": "C", "repo_count": 5 }],
    ...
  }
}
```

---

### `GET /api/profiles`

List all stored profiles.

**Query Parameters**

| Param | Default | Description |
|-------|---------|-------------|
| `page` | `1` | Page number |
| `limit` | `20` | Results per page (max 100) |
| `sort` | `analyzed_at` | `analyzed_at`, `total_stars`, `followers`, `activity_score`, `username` |
| `search` | — | Filter by username, name, or location |

**Response `200`**
```json
{
  "profiles": [...],
  "total": 42,
  "page": 1,
  "limit": 20,
  "totalPages": 3
}
```

---

### `GET /api/profiles/:username`

Get a single stored profile.

**Response `200`**
```json
{ "data": { ... } }
```

**Response `404`**
```json
{ "error": "Profile \"xyz\" not found. Use POST /api/profiles/analyze to fetch it." }
```

---

### `PUT /api/profiles/:username/refresh`

Re-fetch latest GitHub data and update the stored record.

**Response `200`**
```json
{ "message": "Profile for \"torvalds\" refreshed successfully", "data": { ... } }
```

---

### `DELETE /api/profiles/:username`

Remove a stored profile.

**Response `200`**
```json
{ "message": "Profile for \"torvalds\" deleted successfully" }
```

---

## Database Schema

See [`schema.sql`](./schema.sql) for the full DDL.

Key columns in `github_profiles`:

| Column | Type | Description |
|--------|------|-------------|
| `username` | VARCHAR | GitHub login (unique key) |
| `public_repos` | INT | Number of public repositories |
| `followers` | INT | Follower count |
| `total_stars` | INT | Sum of stars across all repos |
| `total_forks` | INT | Sum of forks across all repos |
| `original_repos` | INT | Non-forked repos |
| `top_languages` | JSON | Top 5 languages by repo count |
| `top_repos` | JSON | Top 5 repos by star count |
| `account_age_days` | INT | Days since account creation |
| `activity_score` | INT | 0-100 heuristic engagement score |

---

## Deployment

The app can be deployed on any Node.js host (Railway, Render, Heroku, EC2, etc.).

1. Set all environment variables on the host
2. Run `npm run migrate` once to set up the database
3. Start with `npm start`

---

## Postman Collection

Import [`postman_collection.json`](./postman_collection.json) into Postman for ready-to-use requests. Set the `baseUrl` variable to your deployed URL.
