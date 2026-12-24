import React, { useState } from "react";
import "./Certifications.css";

const featured = [
  {
    name: "Microsoft Certified: Azure Fundamentals (AZ-900)",
    issuer: "Microsoft",
  },
  {
    name: "IELTS Academic Overall Band 5.5",
    issuer: "British Council",
    date: "October 2025",
  },
  {
    name: "Introduction to Networking and Storage with Honors",
    issuer: "IBM",
  },
];

const more = [
  {
    name: "Database Management Essentials",
    issuer: "University of Colorado System",
  },
  {
    name: "Data Structures",
    issuer: "UC San Diego",
  },
  {
    name: "Computer Hardware and Software",
    issuer: "UC Irvine",
  },
  {
    name: "Object-Oriented Programming Concepts",
    issuer: "LearnQuest",
  },
  {
    name: "Introduction to Java",
    issuer: "LearnQuest",
  },
];

function CertCard({
  cert,
  featuredCard = false,
}: {
  cert: { name: string; issuer: string; date?: string };
  featuredCard?: boolean;
}) {
  return (
    <div className={`certification-item${featuredCard ? " certification-item--featured" : ""}`}>
      <h3 className="certification-name">{cert.name}</h3>
      <div className="certification-meta">
        <span className="certification-issuer">{cert.issuer}</span>
        {cert.date && <span className="certification-date">{cert.date}</span>}
      </div>
    </div>
  );
}

const Certifications: React.FC = () => {
  const [showMore, setShowMore] = useState(false);

  return (
    <section className="certifications-section" id="certifications">
      <div className="certifications-container">
        <h2 className="section-title">Certifications</h2>
        <div className="certifications-list">
          {featured.map((cert) => (
            <CertCard key={cert.name} cert={cert} featuredCard />
          ))}
        </div>
        <button
          type="button"
          className="certifications-more"
          onClick={() => setShowMore((open) => !open)}
          aria-expanded={showMore}
        >
          {showMore ? "Hide more certificates" : "More certificates"}
        </button>
        {showMore && (
          <div className="certifications-list certifications-list--more">
            {more.map((cert) => (
              <CertCard key={cert.name} cert={cert} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Certifications;
