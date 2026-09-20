import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";
import "../styles/login.css"; // reuse same CSS for consistency

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleRegister(e) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      navigate("/chat");
    } catch (err) {
      setError(err.code === "auth/email-already-in-use"
        ? "An account with that email already exists."
        : err.code === "auth/weak-password"
        ? "Password should be at least 6 characters."
        : "Could not create your account. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="login-page">

    {/* LEFT SIDE */}
    <div className="login-left">
      <div className="login-card">
        <h1>Create an Account</h1>
        <p className="subtitle">Join to save chats and track your emotions!</p>

        <form onSubmit={handleRegister}>
          <div className="input-group">
            <input type="email" placeholder="Email Address" value={email}
              onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="input-group">
            <input type="password" placeholder="Password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </div>

          <div className="input-group">
            <input type="password" placeholder="Confirm Password" value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} required />
          </div>

          {error && (
            <p style={{ color: "#c0392b", marginBottom: "1rem" }}>
              {error}
            </p>
          )}

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p className="signup-link">
          Already have an account?{" "}
          <span onClick={() => navigate("/login")}>Log in</span>
        </p>
      </div>
    </div>
    <div className="login-right">
      <div className="blob-ring blob-ring--1"></div>
      <div className="blob-bg"></div>
      <div className="blob-ring blob-ring--2"></div>
      <div className="blob-bg2"></div>
    </div>
  </div>
  );
}
