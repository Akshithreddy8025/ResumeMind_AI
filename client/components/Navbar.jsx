"use client";


import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  HiOutlineBars3,
  HiOutlineXMark,
  HiOutlineMagnifyingGlass,
} from "react-icons/hi2";

import ProfileMenu from "./ProfileMenu";

const publicLinks = [
  { label: "Home", href: "/" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
];

const dashboardLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Resumes", href: "/resumes" },
  { label: "Reports", href: "/report" },
  { label: "Skills", href: "/skills" },
  { label: "Roadmap", href: "/roadmap" },
  { label: "Templates", href: "/templates" },
  { label: "Company Match", href: "/company-match" },
];

function readWorkspaceArray(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  const value = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error(`${key} is not a list`);
  return value.filter((item) => item && typeof item === "object");
}

function searchWorkspace(query) {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return [];

  const resumes = [
    ...readWorkspaceArray("resumemind_saved_resumes"),
    ...readWorkspaceArray("resumemind_created_resumes"),
  ];
  const reports = [
    ...readWorkspaceArray("resumemind_saved_reports"),
    ...readWorkspaceArray("resumemind_analysis_history"),
  ];

  const resumeResults = resumes
    .filter((resume, index, all) =>
      all.findIndex((item) => String(item.id) === String(resume.id)) === index
    )
    .filter((resume) => resume.id)
    .map((resume) => ({
      id: String(resume.id),
      title: resume.title || resume.resumeTitle || resume.name || "Saved resume",
      details: [resume.targetRole || resume.role, resume.targetCompany || resume.company]
        .filter(Boolean)
        .join(" · "),
      href: `/resumes/${encodeURIComponent(String(resume.id))}/edit`,
      type: "Resume",
    }));

  const reportResults = reports
    .filter((report, index, all) =>
      report.id &&
      all.findIndex((item) => String(item.id) === String(report.id)) === index
    )
    .map((report) => {
      const result = report.result && typeof report.result === "object" ? report.result : report;
      const meta = report.meta && typeof report.meta === "object" ? report.meta : {};
      return {
        id: String(report.id),
        title: meta.fileName || result.fileName || result.resumeName || "Resume report",
        details: [meta.company || result.company || result.selectedCompany, meta.role || result.role || result.selectedRole]
          .filter(Boolean)
          .join(" · "),
        href: `/report/${encodeURIComponent(String(report.id))}`,
        type: "Report",
      };
    });

  return [...resumeResults, ...reportResults]
    .filter((item) => `${item.title} ${item.details}`.toLowerCase().includes(normalizedQuery))
    .slice(0, 8);
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState("");
  const searchPanelRef = useRef(null);

  useEffect(() => {
    const checkSession = () => {
      if (typeof window === "undefined") return;

      const session = localStorage.getItem("resumemind_session");
      setIsLoggedIn(Boolean(session));
    };

    checkSession();

    window.addEventListener("storage", checkSession);
    window.addEventListener("focus", checkSession);

    return () => {
      window.removeEventListener("storage", checkSession);
      window.removeEventListener("focus", checkSession);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = mobileOpen ? "hidden" : previousOverflow;

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !searchTerm.trim()) return undefined;

    const refreshSearch = () => {
      try {
        setSearchResults(searchWorkspace(searchTerm));
        setSearchError("");
      } catch (error) {
        console.error("Unable to refresh workspace search:", error);
        setSearchResults([]);
        setSearchError("Saved workspace data could not be read.");
      }
    };

    window.addEventListener("storage", refreshSearch);
    window.addEventListener("resumemind:workspace-updated", refreshSearch);
    return () => {
      window.removeEventListener("storage", refreshSearch);
      window.removeEventListener("resumemind:workspace-updated", refreshSearch);
    };
  }, [isLoggedIn, searchTerm]);

  const isActive = (href) => {
    if (href.startsWith("#")) return false;
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const links = isLoggedIn ? dashboardLinks : publicLinks;

  const updateSearch = (value) => {
    setSearchTerm(value);
    setSearchError("");
    setSearchOpen(true);
    try {
      setSearchResults(searchWorkspace(value));
    } catch (error) {
      console.error("Unable to search workspace data:", error);
      setSearchResults([]);
      setSearchError("Saved workspace data could not be read.");
    }
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      setSearchOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && searchOpen) {
      event.preventDefault();
      searchPanelRef.current?.querySelector("a")?.focus();
    }
    if (event.key === "Enter" && searchResults.length === 1) {
      router.push(searchResults[0].href);
      setSearchOpen(false);
    }
  };

  return (
    <>
      <header
        className={`navbar-wrapper${scrolled ? " scrolled" : ""}`}
        data-navbar="resumemind"
      >
        <nav className="navbar" aria-label="Primary navigation">
          <Link
            href={isLoggedIn ? "/dashboard" : "/"}
            className="navbar-logo"
            aria-label="ResumeMind AI"
          >
            <span className="logo-icon" aria-hidden="true">
              RM
            </span>

            <span className="logo-text">
              <strong>ResumeMind</strong>
              <small>AI Resume Intelligence</small>
            </span>
          </Link>

          <div className="navbar-links">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={isActive(item.href) ? "active" : ""}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="navbar-right">
            {isLoggedIn ? (
              <>
                <div className="navbar-search-container">
                  <label className="navbar-search" htmlFor="navbar-workspace-search">
                    <HiOutlineMagnifyingGlass aria-hidden="true" />
                    <input
                      id="navbar-workspace-search"
                      type="search"
                      placeholder="Search resumes and reports..."
                      autoComplete="off"
                      value={searchTerm}
                      aria-controls="navbar-search-results"
                      aria-expanded={searchOpen}
                      aria-describedby="navbar-search-help"
                      onFocus={() => setSearchOpen(true)}
                      onChange={(event) => updateSearch(event.target.value)}
                      onKeyDown={handleSearchKeyDown}
                    />
                  </label>
                  <span id="navbar-search-help" className="visually-hidden">
                    Search locally saved resumes and reports. Press Escape to close results.
                  </span>
                  {searchOpen ? (
                    <div
                      className="navbar-search-panel"
                      id="navbar-search-results"
                      ref={searchPanelRef}
                      aria-live="polite"
                    >
                      {searchError ? (
                        <p role="status">{searchError}</p>
                      ) : !searchTerm.trim() ? (
                        <p role="status">Enter a title, role, or company to search your workspace.</p>
                      ) : searchResults.length ? (
                        <ul>
                          {searchResults.map((item) => (
                            <li key={`${item.type}-${item.id}`}>
                              <Link href={item.href} onClick={() => setSearchOpen(false)}>
                                <span>{item.title}</span>
                                <small>{item.details || item.type}</small>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p role="status">No saved resumes or reports match “{searchTerm.trim()}”.</p>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="navbar-profile">
                  <ProfileMenu />
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="login-btn">
                  Login
                </Link>

                <Link href="/signup" className="primary-btn">
                  Get Started
                </Link>
              </>
            )}

            <button
              type="button"
              className="mobile-toggle"
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileOpen((previous) => !previous)}
            >
              {mobileOpen ? (
                <HiOutlineXMark aria-hidden="true" />
              ) : (
                <HiOutlineBars3 aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>
      </header>

      <div
        className={`mobile-backdrop${mobileOpen ? " show" : ""}`}
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
      />

      <div
        id="mobile-menu"
        className={`mobile-menu${mobileOpen ? " open" : ""}`}
        aria-hidden={!mobileOpen}
      >
        <div className="mobile-menu-links">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={isActive(item.href) ? "active" : ""}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {!isLoggedIn && (
          <div className="mobile-auth-actions">
            <Link href="/login" className="login-btn" onClick={() => setMobileOpen(false)}>
              Login
            </Link>
            <Link href="/signup" className="primary-btn" onClick={() => setMobileOpen(false)}>
              Get Started
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
