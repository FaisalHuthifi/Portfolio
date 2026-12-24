import React from "react";
import "./Skills.css";

const groups = [
  {
    title: "Hard Skills",
    usedIn: "Cloud, support, automation, and project work",
    skills: [
      "Azure Fundamentals",
      "IT Support",
      "Device Configuration",
      "SCCM",
      "Power BI",
      "Python",
      "Docker",
      "n8n",
      "TypeScript",
      "React Native",
      "C#",
      ".NET",
    ],
  },
  {
    title: "Soft Skills",
    usedIn: "Used across internships, bootcamp work, and project delivery",
    skills: [
      "Problem-Solving",
      "Communication",
      "Teamwork",
      "Adaptability",
      "Time Management",
      "Attention to Detail",
    ],
  },
];

const Skills: React.FC = () => {
  return (
    <section className="skills-section" id="skills">
      <div className="skills-container">
        <h2 className="section-title">Technical Expertise</h2>
        <div className="skills-groups">
          {groups.map((group) => (
            <div key={group.title} className="skill-group">
              <h3>{group.title}</h3>
              <p className="skill-used-in">{group.usedIn}</p>
              <div className="skill-tags">
                {group.skills.map((skill) => (
                  <span key={skill} className="skill-tag">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Skills;
