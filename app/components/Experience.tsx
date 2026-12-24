import React from "react";
import "./Experience.css";

const experiences = [
  {
    role: "SDA Cloud Computing Bootcamp",
    company: "Saudi Digital Academy",
    location: "Professional Development",
    period: "10/2026",
    description:
      "Learned Azure fundamentals, cloud infrastructure, networking, security, and automation, with hands-on experience using Python, Docker, and n8n.",
  },
  {
    role: "Administrative Assistant",
    company: "Saudi Ground Services",
    location: "Jeddah",
    period: "03/2025 - 06/2025",
    description:
      "Managed IT equipment receiving, labeling, inventory, storage, and distribution to departments.\nCoordinated procurement, documentation, and follow-up with vendors and internal teams; worked with the Airport Director to address operational requests.",
  },
  {
    role: "Trainee",
    company: "The Saudi National Bank",
    location: "Jeddah",
    period: "06/2024 - 07/2024",
    description:
      "Deployed software and applied security patches using Microsoft SCCM; assisted with device policy updates.\nCollected and analyzed operational data and created Power BI dashboards and reports for business analysis.",
  },
];

const Experience: React.FC = () => {
  return (
    <section className="experience-section" id="experience">
      <div className="experience-container">
        <h2 className="section-title">Experience</h2>
        <div className="experience-list">
          {experiences.map((exp) => (
            <div key={`${exp.company}-${exp.role}`} className="experience-item">
              <h3 className="experience-role">{exp.role}</h3>
              <div className="experience-meta">
                <span className="experience-company">{exp.company}</span>
                <span className="experience-location">{exp.location}</span>
                <span className="experience-period">{exp.period}</span>
              </div>
              {exp.description.split("\n").map((line) => (
                <p className="experience-description" key={line}>
                  {line}
                </p>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Experience;
