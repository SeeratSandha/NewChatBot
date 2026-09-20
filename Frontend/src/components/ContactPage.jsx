import { useState } from "react";
import Navbar from "./Navbar";
import "../styles/ContactPage.css";

export default function ContactPage() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const res = await fetch("http://localhost:5003/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setSent(true);
    } catch {
      setError("Couldn't send your message right now. Please try again in a moment.");
    }
    setSending(false);
  };

  return (
    <div className="contact-page">
      <Navbar variant="solid" />

      <section className="contact-section">
        <div className="contact-left">
          <h1 className="contact-title">Contact Us</h1>
          <p className="contact-eyebrow">Get in Touch</p>
        </div>

        <div className="contact-right">
          <p className="contact-intro">
            Feel free to reach out with any questions about Nexi. We're here to help
            you get the most out of your AI companion.
          </p>

          {sent ? (
            <p className="contact-success">Thanks for reaching out — we'll get back to you soon.</p>
          ) : (
            <form className="contact-form" onSubmit={handleSubmit}>
              <div className="contact-row">
                <div className="contact-field">
                  <label>First name *</label>
                  <input type="text" required value={form.firstName} onChange={handleChange("firstName")} />
                </div>
                <div className="contact-field">
                  <label>Last name *</label>
                  <input type="text" required value={form.lastName} onChange={handleChange("lastName")} />
                </div>
              </div>

              <div className="contact-field">
                <label>Email *</label>
                <input type="email" required value={form.email} onChange={handleChange("email")} />
              </div>

              <div className="contact-field">
                <label>Write a message</label>
                <input type="text" value={form.message} onChange={handleChange("message")} />
              </div>

              {error && <p className="contact-error">{error}</p>}

              <button type="submit" className="contact-submit" disabled={sending}>
                {sending ? "Sending..." : "Submit"}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
