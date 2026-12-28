import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Hero from "./components/Hero";
import About from "./components/About";
import Skills from "./components/Skills";
import Experience from "./components/Experience";
import Certifications from "./components/Certifications";
import Projects, { isProjectDetailSlug, projectAnchorId } from "./components/Projects";
import Contact from "./components/Contact";
import LetterGlitch from "./components/LetterGlitch.jsx";
import CareerWrapped from "./wrapped/CareerWrapped";
import "./app.css";

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "certifications", label: "Certifications" },
  { id: "contact", label: "Contact" },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];
type NavTarget = "home" | SectionId;

function isSectionId(value: string): value is SectionId {
  return SECTIONS.some((section) => section.id === value);
}

function parseLocation(pathname: string): {
  section: NavTarget;
  projectSlug?: string;
  unknown: boolean;
} {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return { section: "home", unknown: false };

  const [section, projectSlug] = parts;
  if (section === "wrapped") return { section: "home", unknown: false };
  if (!isSectionId(section)) return { section: "home", unknown: true };
  if (section === "projects" && projectSlug) {
    return { section: "projects", projectSlug: decodeURIComponent(projectSlug), unknown: false };
  }
  if (parts.length > 1) return { section: "home", unknown: true };
  return { section, unknown: false };
}

function pathFor(section: NavTarget, projectSlug?: string) {
  if (section === "home") return "/";
  if (section === "projects" && projectSlug) return `/projects/${projectSlug}`;
  return `/${section}`;
}

function sectionFromScroll(): NavTarget {
  if (window.scrollY < 8) return "home";
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
    return "contact";
  }

  const marker = 128;
  let current: SectionId = "about";
  for (const section of SECTIONS) {
    const element = document.getElementById(section.id);
    if (!element) continue;
    if (element.getBoundingClientRect().top <= marker) current = section.id;
  }
  return current;
}

function scrollToTarget(section: NavTarget, projectSlug: string | undefined, smooth: boolean) {
  const behavior: ScrollBehavior = smooth ? "smooth" : "auto";
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  if (!smooth) root.style.scrollBehavior = "auto";

  if (section === "home") {
    window.scrollTo({ top: 0, behavior });
  } else {
    const anchor = projectSlug ? projectAnchorId(projectSlug) : null;
    const element = (anchor && document.getElementById(anchor)) || document.getElementById(section);
    element?.scrollIntoView({ behavior, block: "start" });
  }

  if (!smooth) root.style.scrollBehavior = previous;
}

const CV_HREF = `${import.meta.env.BASE_URL}Faisal Alhuthifii CV.pdf`;

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const sourceRef = useRef<"click" | "spy" | "pop">("pop");
  const suppressRef = useRef(false);
  const pinRef = useRef<number | null>(null);
  const firstLoadRef = useRef(true);

  const parsed = parseLocation(location.pathname);
  const isWrapped = location.pathname === "/wrapped" || location.pathname.startsWith("/wrapped/");
  const activeSection = parsed.unknown ? "home" : parsed.section;

  const holdSpy = (smooth: boolean) => {
    suppressRef.current = true;
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      suppressRef.current = false;
      pinRef.current = window.scrollY;
    };

    if (!smooth) {
      window.setTimeout(release, 50);
      return;
    }

    window.addEventListener("scrollend", release, { once: true });
    window.setTimeout(release, 1600);
  };

  const handleSectionChange = (section: NavTarget) => {
    const path = pathFor(section);
    sourceRef.current = "click";
    scrollToTarget(section, undefined, true);
    holdSpy(true);
    if (location.pathname !== path) navigate(path);
    else sourceRef.current = "pop";
  };

  useEffect(() => {
    const current = parseLocation(location.pathname);
    if (current.unknown) {
      sourceRef.current = "pop";
      navigate("/", { replace: true });
      return;
    }

    if (sourceRef.current === "spy") {
      sourceRef.current = "pop";
      return;
    }

    const fromClick = sourceRef.current === "click";
    sourceRef.current = "pop";
    if (fromClick) return;

    const smooth = !firstLoadRef.current;
    firstLoadRef.current = false;
    scrollToTarget(current.section, current.projectSlug, smooth);
    holdSpy(smooth);
  }, [location.pathname, navigate]);

  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (suppressRef.current) return;
        if (location.pathname.startsWith("/wrapped")) return;
        if (pinRef.current !== null && Math.abs(window.scrollY - pinRef.current) < 30) return;
        pinRef.current = null;

        const current = parseLocation(location.pathname);
        if (current.projectSlug && isProjectDetailSlug(current.projectSlug)) return;

        const next = sectionFromScroll();
        const path = pathFor(next);
        if (path === location.pathname) return;

        sourceRef.current = "spy";
        navigate(path, { replace: true });
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [location.pathname, navigate]);

  const openProject = (slug: string) => {
    const path = pathFor("projects", slug);
    if (location.pathname === path) return;
    sourceRef.current = "spy";
    navigate(path, { state: { fromProject: true } });
  };

  const closeProject = () => {
    sourceRef.current = "spy";
    if ((location.state as { fromProject?: boolean } | null)?.fromProject) {
      navigate(-1);
      return;
    }
    if (location.pathname !== "/projects") navigate("/projects", { replace: true });
  };

  if (isWrapped) {
    return <CareerWrapped onExit={() => navigate("/")} />;
  }

  return (
    <div className="app">
      <div className="page-bg" aria-hidden="true">
        <LetterGlitch
          glitchColors={["#ffffff", "#61dca3"]}
          glitchAmount={0.5}
          speed={0.95}
          flow={0.36}
          clickEffect="tear"
          fontSize={10}
          spacing={0.5}
          density={0.59}
          baseOpacity={0.35}
          centerFade={0.35}
          cursorRadius={65}
        />
      </div>
      <nav className="nav-wrapper">
        <div className="nav-content">
          <button
            type="button"
            className={`nav-button ${activeSection === "home" ? "active" : ""}`}
            onClick={() => handleSectionChange("home")}
          >
            Home
          </button>
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              type="button"
              className={`nav-button ${activeSection === section.id ? "active" : ""}`}
              onClick={() => handleSectionChange(section.id)}
              aria-current={activeSection === section.id ? "true" : undefined}
            >
              {section.label}
            </button>
          ))}
          <span className="nav-divider" aria-hidden="true"></span>
          <a
            href={CV_HREF}
            className="nav-button nav-resume"
            download="Faisal_Alhuthifii_CV.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span style={{ marginRight: "0.5rem" }}>
              <i className="fas fa-file-download"></i>
            </span>
            Resume
          </a>
        </div>
      </nav>

      <Hero onViewProjects={() => handleSectionChange("projects")} />

      <main className="main-content">
        <About />
        <Projects
          projectSlug={parsed.section === "projects" ? parsed.projectSlug : null}
          onOpenProject={openProject}
          onCloseProject={closeProject}
        />
        <Experience />
        <Skills />
        <Certifications />
        <Contact />
      </main>

      <footer className="site-footer">
        <p>Faisal AlHuthifi · Jeddah</p>
        <a href="https://github.com/FaisalHuthifi/Portfolio" target="_blank" rel="noopener noreferrer">
          Portfolio source on GitHub
        </a>
      </footer>

      <button
        type="button"
        className="wrapped-fab"
        onClick={() => navigate("/wrapped")}
      >
        <span className="wrapped-fab-mark" aria-hidden="true"></span>
        Career Wrapped
      </button>
    </div>
  );
}
