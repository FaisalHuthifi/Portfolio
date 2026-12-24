import React, { useState } from "react";
import "./Contact.css";

const EMAIL = "faisalmohalhuthifi@gmail.com";

const Contact: React.FC = () => {
  const [copied, setCopied] = useState<"idle" | "ok" | "fail">("idle");

  const handleEmailClick = (subject: string = "", body: string = "") => {
    const mailtoLink = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoLink, "_blank");
  };

  const copyEmail = async () => {
    let copiedOk = false;
    try {
      await navigator.clipboard.writeText(EMAIL);
      copiedOk = true;
    } catch {
      const field = document.createElement("textarea");
      field.value = EMAIL;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.left = "-9999px";
      document.body.appendChild(field);
      field.select();
      copiedOk = document.execCommand("copy");
      field.remove();
    }
    setCopied(copiedOk ? "ok" : "fail");
    window.setTimeout(() => setCopied("idle"), 1800);
  };

  return (
    <section className="contact-section" id="contact">
      <div className="contact-container">
        <h2 className="section-title">Contact Me</h2>
        <div className="contact-content">
          <div className="contact-info">
            <h3>Let's Connect</h3>
            <p>I'm always open to discussing new projects, creative ideas, or opportunities to be part of your vision.</p>

            <div className="info-items">
              <div className="info-item">
                <i className="fas fa-envelope"></i>
                <div>
                  <h4>Email</h4>
                  <p className="contact-email">{EMAIL}</p>
                </div>
              </div>

              <div className="info-item">
                <i className="fas fa-map-marker-alt"></i>
                <div>
                  <h4>Location</h4>
                  <p>Jeddah, Saudi Arabia</p>
                </div>
              </div>
            </div>
          </div>

          <div className="contact-actions">
            <h3>Send me a message</h3>
            <p>Copy the email address, or open your mail app with a ready subject:</p>

            <div className="mailto-buttons">
              <button type="button" className="mailto-button" onClick={copyEmail}>
                <i className="fas fa-copy"></i>
                {copied === "ok" ? "Email copied" : copied === "fail" ? "Copy failed" : "Copy email"}
              </button>

              <button
                type="button"
                className="mailto-button"
                onClick={() => handleEmailClick("Project Inquiry", "Hello Faisal,\n\nI would like to discuss a project with you.\n\nBest regards,")}
              >
                <i className="fas fa-briefcase"></i>
                Project Inquiry
              </button>

              <button
                type="button"
                className="mailto-button"
                onClick={() => handleEmailClick("Job Opportunity", "Hello Faisal,\n\nI have a job opportunity that might interest you.\n\nBest regards,")}
              >
                <i className="fas fa-user-tie"></i>
                Job Opportunity
              </button>

              <button
                type="button"
                className="mailto-button"
                onClick={() => handleEmailClick("General Inquiry", "Hello Faisal,\n\nI would like to get in touch with you.\n\nBest regards,")}
              >
                <i className="fas fa-envelope"></i>
                General Inquiry
              </button>
            </div>
          </div>
        </div>

        <div className="social-links">
          <a
            href="https://github.com/FaisalHuthifi"
            target="_blank"
            rel="noopener noreferrer"
            className="social-link"
            aria-label="GitHub"
          >
            <i className="fab fa-github"></i>
          </a>
          <a
            href="https://www.linkedin.com/in/faisal-alhuthifi"
            target="_blank"
            rel="noopener noreferrer"
            className="social-link"
            aria-label="LinkedIn"
          >
            <i className="fab fa-linkedin"></i>
          </a>
        </div>
      </div>
    </section>
  );
};

export default Contact;
