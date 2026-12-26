require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const port = process.env.PORT || 4000;
const cacheDurationMs = 24 * 60 * 60 * 1000;
const jobsCache = new Map();

app.use(cors());
app.use(express.json());

function getPostedDate(job) {
  const timestamp = Number(job.job_posted_at_timestamp);
  if (Number.isFinite(timestamp) && timestamp > 0) {
    return new Date(timestamp < 1e12 ? timestamp * 1000 : timestamp);
  }
  if (job.job_posted_at_datetime_utc) {
    const parsedDate = new Date(job.job_posted_at_datetime_utc);
    if (!Number.isNaN(parsedDate.getTime())) return parsedDate;
  }
  return null;
}

function getApplyUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

function toJobListing(job) {
  const postedDate = getPostedDate(job);
  const location = job.job_is_remote
    ? "Remote"
    : [job.job_city, job.job_state, job.job_country].filter(Boolean).join(", ");

  return {
    id: job.job_id || `${job.employer_name}-${job.job_title}-${postedDate?.getTime()}`,
    title: job.job_title || "Software Developer",
    company: job.employer_name || "Company not listed",
    location: location || "Location not listed",
    source: job.job_publisher || "Job board",
    employmentType: job.job_employment_type || "",
    postedAt: postedDate ? postedDate.toISOString() : null,
    description: (job.job_description || "").replace(/\s+/g, " ").trim().slice(0, 320),
    applyUrl: getApplyUrl(job.job_apply_link),
  };
}

async function fetchRecentJobs(forceRefresh, keyword, location) {
  const apiKey = process.env.RAPIDAPI_KEY;
  if (!apiKey) {
    const error = new Error("Set RAPIDAPI_KEY in your .env file to load job listings.");
    error.statusCode = 503;
    throw error;
  }

  const cacheKey = `${keyword}::${location}`.toLowerCase();
  const cached = jobsCache.get(cacheKey);
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  const query = new URLSearchParams({
    query: `${keyword} jobs in ${location}`,
    page: "1",
    num_pages: "2",
    date_posted: "today",
    country: "in",
    language: "en",
  });
  let response;
  try {
    response = await fetch(`https://jsearch.p.rapidapi.com/search?${query}`, {
      headers: {
        "X-RapidAPI-Key": apiKey,
        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
      },
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    const error = new Error("Could not reach the job search provider. Check your internet connection and try again.");
    error.statusCode = 502;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(`Job search provider returned HTTP ${response.status}. Check your API key and plan.`);
    error.statusCode = 502;
    throw error;
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    const error = new Error("The job search provider returned an unreadable response.");
    error.statusCode = 502;
    throw error;
  }

  if (!Array.isArray(payload.data)) {
    const error = new Error("The job search provider returned an unexpected response.");
    error.statusCode = 502;
    throw error;
  }

  const cutoff = Date.now() - cacheDurationMs;
  const jobs = payload.data
    .map(toJobListing)
    .filter((job) => job.postedAt && new Date(job.postedAt).getTime() >= cutoff)
    .sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt))
    .slice(0, 1);
  const data = { jobs, refreshedAt: new Date().toISOString() };

  jobsCache.set(cacheKey, { data, expiresAt: Date.now() + cacheDurationMs });
  return data;
}

app.get("/api/jobs", async (req, res) => {
  try {
    const keyword = String(req.query.keyword || "React, Next.js, TypeScript").trim().slice(0, 80);
    const location = String(req.query.location || "Gurugram, India").trim().slice(0, 80);
    res.json(await fetchRecentJobs(req.query.refresh === "1", keyword, location));
  } catch (error) {
    res.status(error.statusCode || 500).json({ error: error.message || "Could not load recent jobs." });
  }
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

if (process.env.NODE_ENV === "production") {
  const clientPath = path.join(__dirname, "..", "dist");
  app.use(express.static(clientPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(clientPath, "index.html"));
  });
}

app.listen(port, () => {
  console.log(`Job Portal API listening on http://localhost:${port}`);
});
