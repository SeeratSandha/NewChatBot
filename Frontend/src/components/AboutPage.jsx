import Navbar from "./Navbar";
import "../styles/AboutPage.css";

const USES = [
  {
    title: "Everyday check-ins",
    desc: "A quick, judgment-free space to talk through how your day is going.",
  },
  {
    title: "Working through a problem",
    desc: "Nexi asks clarifying follow-up questions when something you share is vague, so it can actually help instead of guessing.",
  },
  {
    title: "Quick lookups & suggestions",
    desc: "When it's genuinely useful — like comparing options or shopping for something — Nexi can pull in real links from the web.",
  },
  {
    title: "Tracking your own patterns",
    desc: "Your Analytics page shows how often you chat, for how long, and the emotional tone of your conversations over time.",
  },
];

const KEEP_IN_MIND = [
  "Nexi is an AI companion, not a licensed therapist, doctor, or counselor — it should never replace professional care.",
  "If you're in crisis or in danger, please contact local emergency services or a crisis line directly — don't rely on Nexi for that.",
  "AI responses can be wrong or misread what you meant. Use judgment, especially for anything important.",
  "Your conversations are stored so your sessions and analytics work — treat this like any other place you'd keep personal notes.",
];

export default function AboutPage() {
  return (
    <div className="about-page">
      <Navbar variant="solid" />

      <section className="about-hero">
        <p className="about-eyebrow">About</p>
        <h1 className="about-title">The story behind Nexi</h1>
        <p className="about-lead">
          Nexi is an emotionally intelligent AI companion — built to have real conversations,
          notice how you're feeling, and actually help rather than just reply.
        </p>
      </section>

      <section className="about-section">
        <h2 className="about-section-title">Why Nexi exists</h2>
        <p className="about-section-text">
          Most chatbots treat every message the same way, regardless of tone. Nexi was built to
          do better: it reads the emotional tone of what you write, asks clarifying questions
          when you're vague instead of guessing, and can pull in real information from the web
          when that's genuinely useful — all while keeping a simple, calm interface out of the way.
        </p>
      </section>

      <section className="about-section">
        <h2 className="about-section-title">About the developer</h2>
        <div className="about-dev">
          <img
            src="/seerat-headshot.jpg"
            alt="Seerat Sandha"
            className="about-dev-avatar"
          />
          <div className="about-dev-info">
            <p className="about-dev-name">Seerat Sandha</p>
            <p className="about-dev-role">Computer Science, University of Northern Colorado &apos;26</p>
            <p className="about-section-text">
              I'm the developer behind Nexi, built end-to-end — from the emotion-aware chat engine
              to the analytics dashboard and games you see here. I'm drawn to the intersection of AI
              and everyday experience, and I built this project as a full-stack deep dive into that:
              designing a system that actually reads context instead of just reacting to it, while
              picking up new tools and technologies along the way.
            </p>
          </div>
        </div>
      </section>

      <section className="about-section">
        <h2 className="about-section-title">What Nexi is for</h2>
        <div className="about-uses-grid">
          {USES.map((u) => (
            <div key={u.title} className="about-use-card">
              <h3 className="about-use-title">{u.title}</h3>
              <p className="about-use-desc">{u.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="about-section about-keep-in-mind">
        <h2 className="about-section-title">Things to keep in mind</h2>
        <ul className="about-keep-list">
          {KEEP_IN_MIND.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
