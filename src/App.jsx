import { useCallback, useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  ChevronRight,
  Clock3,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
} from "lucide-react";

function getJobBoardLinks(keyword, location) {
  const keywordQuery = encodeURIComponent(keyword);
  const locationQuery = encodeURIComponent(location);
  const firstKeyword = keyword.split(/[|,]/)[0].trim().toLowerCase();
  const cutshortKeyword = firstKeyword.includes("react")
    ? "reactjs"
    : firstKeyword.includes("next")
      ? "nextjs"
      : firstKeyword.includes("typescript")
        ? "typescript"
        : "software";
  const locationLower = location.toLowerCase();
  const cutshortLocation = /gurugram|gurgaon|delhi/.test(locationLower)
    ? "delhi-ncr-gurgaon-noida"
    : location
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "india";

  return [
    {
      name: "LinkedIn",
      url: `https://www.linkedin.com/jobs/search/?keywords=${keywordQuery}&location=${locationQuery}&f_TPR=r86400&sortBy=DD`,
    },
    {
      name: "Naukri.com",
      url: `https://www.naukri.com/jobs-in-${locationQuery}?k=${keywordQuery}&jobAge=1`,
    },
    {
      name: "Shine.com",
      url: `https://www.shine.com/job-search/${keywordQuery}-jobs-in-${locationQuery}`,
    },
    {
      name: "Hirist",
      url: `https://www.hirist.com/search?query=${keywordQuery}&location=${locationQuery}`,
    },
    {
      name: "Wellfound",
      url: `https://wellfound.com/jobs?query=${keywordQuery}&location=${locationQuery}`,
    },
    {
      name: "Foundit",
      url: "https://www.foundit.in/",
    },
    {
      name: "Cutshort",
      url: `https://cutshort.io/jobs/${cutshortKeyword}-jobs-in-${cutshortLocation}`,
    },
    {
      name: "Instahyre",
      url: "https://www.instahyre.com/",
    },
  ];
}

function formatRefreshTime(value) {
  if (!value) return "Updating…";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  }).format(new Date(value));
}

function formatPostedTime(value) {
  if (!value) return "Recently";
  const hoursAgo = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3600000));
  if (hoursAgo < 1) return "Just posted";
  if (hoursAgo === 1) return "1 hour ago";
  if (hoursAgo < 24) return `${hoursAgo} hours ago`;
  return "Today";
}

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [refreshedAt, setRefreshedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("React, Next.js, TypeScript");
  const [location, setLocation] = useState("Gurugram, India");
  const [activeSearch, setActiveSearch] = useState({
    keyword: "React, Next.js, TypeScript",
    location: "Gurugram, India",
  });

  const loadJobs = useCallback(async (forceRefresh = false, searchParams = activeSearch) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        keyword: searchParams.keyword,
        location: searchParams.location,
      });
      if (forceRefresh) params.set("refresh", "1");
      const response = await fetch(`/api/jobs?${params}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Could not load recent jobs (${response.status}).`);
      }
      setJobs(data.jobs);
      setRefreshedAt(data.refreshedAt);
    } catch (loadError) {
      setError(loadError.message || "Could not load recent jobs.");
    } finally {
      setLoading(false);
    }
  }, [activeSearch]);

  useEffect(() => {
    loadJobs();
    const timer = window.setInterval(loadJobs, 24 * 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [loadJobs]);

  function handleSearch(event) {
    event.preventDefault();
    const nextSearch = {
      keyword: keyword.trim() || "Software Developer",
      location: location.trim() || "India",
    };
    setKeyword(nextSearch.keyword);
    setLocation(nextSearch.location);
    setActiveSearch(nextSearch);
    loadJobs(false, nextSearch);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Job Portal home">
          <span className="brand-mark"><BriefcaseBusiness size={19} /></span>
          <span>career<span className="brand-accent">flow</span></span>
        </a>

        <div className="nav-caption">WORKSPACE</div>
        <a className="nav-item active" href="#jobs" aria-current="page">
          <BriefcaseBusiness size={18} />
          <span>Jobs</span>
          <ChevronRight className="nav-chevron" size={16} />
        </a>

        <div className="sidebar-bottom">
          <div className="profile-card">
            <div className="avatar">YJ</div>
            <div className="profile-copy">
              <strong>Yashwant Jha</strong>
              <span>Software Developer</span>
            </div>
            <span className="online-dot" aria-label="Active" />
          </div>
        </div>
      </aside>

      <main className="main-content" id="jobs">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={14} /><strong>Jobs</strong></div>
          <div className="topbar-status"><span className="status-dot" /> Daily updates enabled</div>
        </header>

        <section className="content-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR DAILY MATCHES</div>
              <h1>Latest job<span className="heading-period">.</span></h1>
              <p className="subtitle">The newest opening matched to your resume skills.</p>
            </div>
            <button className="refresh-button" type="button" onClick={() => loadJobs(true, activeSearch)} disabled={loading}>
              <RefreshCw size={16} className={loading ? "spinning" : ""} />
              Refresh jobs
            </button>
          </div>

          <div className="filter-row">
            <div className="freshness-pill"><span className="freshness-dot" /> Posted in the last 24 hours</div>
            <div className="updated-label">Updated {formatRefreshTime(refreshedAt)}</div>
          </div>

          <form className="job-search" onSubmit={handleSearch}>
            <label className="search-field">
              <Search size={16} />
              <span className="sr-only">Keywords</span>
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Job title, skills or company"
              />
            </label>
            <label className="search-field location-field">
              <MapPin size={16} />
              <span className="sr-only">Location</span>
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="City or country"
              />
            </label>
            <button className="search-button" type="submit" disabled={loading}>
              <Search size={16} />
              Search jobs
            </button>
          </form>

          <nav className="job-board-links" aria-label="Job board searches">
            {getJobBoardLinks(activeSearch.keyword, activeSearch.location).map((board) => (
              <a key={board.name} href={board.url} target="_blank" rel="noopener noreferrer">
                {board.name}<ExternalLink size={13} />
              </a>
            ))}
          </nav>

          {error && <div className="error-banner" role="alert">{error}</div>}

          <section className="job-list" aria-label="Recent job listings">
            <div className="list-heading">
              <span>JOB TITLE</span>
              <span>COMPANY &amp; LOCATION</span>
              <span>POSTED</span>
              <span>SOURCE</span>
              <span>APPLY</span>
            </div>
            {jobs.map((job, index) => (
              <article className="job-row" key={job.id} style={{ "--row-index": index }}>
                <div className="title-cell">
                  <strong title={job.title}>{job.title}</strong>
                  {job.description && <span>{job.description}</span>}
                </div>
                <div className="company-cell">
                  <strong title={job.company}>{job.company}</strong>
                  <span><MapPin size={12} />{job.location}</span>
                  <span className="source-inline">{job.source}</span>
                </div>
                <div className="posted-cell">
                  <Clock3 size={13} />
                  <span>{formatPostedTime(job.postedAt)}</span>
                </div>
                <div className="source-cell">{job.source}</div>
                <div className="apply-cell">
                  {job.applyUrl ? (
                    <a href={job.applyUrl} target="_blank" rel="noopener noreferrer">
                      Apply <ExternalLink size={13} />
                    </a>
                  ) : (
                    <span className="apply-unavailable">Unavailable</span>
                  )}
                </div>
              </article>
            ))}
            {!loading && !error && jobs.length === 0 && (
              <div className="empty-state">No matching jobs were posted in the last 24 hours.</div>
            )}
            {loading && jobs.length === 0 && (
              <div className="loading-state"><span className="loader" /> Loading recent jobs…</div>
            )}
          </section>

          <div className="results-footer">
            <span><span className="footer-dot" /> {jobs.length} recent job{jobs.length === 1 ? "" : "s"}</span>
            <span>Matched to your resume skills</span>
          </div>
        </section>
        <footer className="page-footer">Career opportunities, refreshed daily.</footer>
      </main>
    </div>
  );
}
