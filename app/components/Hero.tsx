import { useEffect, useState } from "react";
import ParticleRays from "./ParticleRays.jsx";
import "./Hero.css";

const phrases = [
  "إِنَّ مَعَ العُسْرِ يُسْرًا",
  "مُسْتَحِيلُكَ عِنْدَ اللهِ هَيِّنٌ",
  "عَلَيْنَا السَّعْيُ، وَاللهُ يَتَوَلَّى النَّتَائِجَ",
  "وَبِالشُّكْرِ تَدُومُ النِّعَمُ",
  "حَارِبْ مِنْ أَجْلِ أَحْلَامِكَ",
  "جِهَادُ العِشْرِينَ وَلَا نَدَمَ الأَرْبَعِينَ",
  "مِنِّي السَّعْيُ، وَمِنَ اللهِ السَّعَةُ",
  "اللَّهُمَّ ارْفَعْنِي دِينًا وَخُلُقًا وَعِلْمًا وَرِزْقًا",
];

const STORAGE_KEY = "heroPhraseIndex";
const MOBILE_QUERY = "(max-width: 768px)";
const CV_HREF = `${import.meta.env.BASE_URL}Faisal Alhuthifii CV.pdf`;

function pickPhraseIndex() {
  let lastIndex: number | null = null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      const parsed = Number(stored);
      if (Number.isInteger(parsed)) lastIndex = parsed;
    }
  } catch {
    lastIndex = null;
  }

  let index = Math.floor(Math.random() * phrases.length);
  if (phrases.length > 1 && lastIndex !== null) {
    while (index === lastIndex) {
      index = Math.floor(Math.random() * phrases.length);
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, String(index));
  } catch {
    // Ignore storage failures (private mode, quota, etc.)
  }

  return index;
}

export default function Hero({ onViewProjects }: { onViewProjects: () => void }) {
  const [phrase, setPhrase] = useState("");
  const [visible, setVisible] = useState(false);
  const [particleCount, setParticleCount] = useState(7000);

  useEffect(() => {
    const index = pickPhraseIndex();
    setPhrase(phrases[index]);
    const timer = window.setTimeout(() => setVisible(true), 40);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const update = () => setParticleCount(media.matches ? 4000 : 7000);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <>
      <div className="hero-rays">
        <ParticleRays
          color="#94a3b8"
          particleColor="#94a3b8"
          angle={0}
          spread={1}
          particleCount={particleCount}
          particleSize={0.82}
          intensity={1.18}
          sparkle={1}
          rippleStrength={1}
          intro={true}
        />
      </div>
      <section className="hero" id="home">
        <div className={`hero-copy${visible ? " is-visible" : ""}`}>
          <p className="hero-kicker">Jeddah · Information Technology Graduate</p>
          <h1 className="hero-name">Faisal AlHuthifi</h1>
          <p className="hero-role">Cloud Computing</p>
          <p className="hero-phrase" dir="rtl" lang="ar">
            {phrase}
          </p>
          <div className="hero-actions">
            <button type="button" className="hero-button hero-button-primary" onClick={onViewProjects}>
              View Projects
            </button>
            <a
              className="hero-button hero-button-secondary"
              href={CV_HREF}
              download="Faisal_Alhuthifii_CV.pdf"
              target="_blank"
              rel="noopener noreferrer"
            >
              Download CV
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
