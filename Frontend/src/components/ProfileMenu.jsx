// Avatar button in the navbar — opens a small dropdown (Edit Profile / Log
// out) and owns the profile settings modal. Drop into any authenticated
// navbar in place of a standalone logout button.
import { useState, useEffect, useRef } from "react";
import { auth } from "../firebase";
import { getProfile } from "../api/user";
import ProfileModal from "./ProfileModal";
import "../styles/Profile.css";

export default function ProfileMenu({ onLogout }) {
  const [profile, setProfile] = useState({ displayName: null, avatar: null, theme: "default" });
  const [menuOpen, setMenuOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    getProfile().then(data => {
      if (!data) return;
      setProfile(data);
    });
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => { if (!wrapRef.current?.contains(e.target)) setMenuOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const displayName = profile.displayName || auth.currentUser?.email?.split("@")[0] || "there";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <div className="pm-wrap" ref={wrapRef}>
      <button className="pm-avatar-btn" onClick={() => setMenuOpen(o => !o)} title={displayName}>
        {profile.avatar ? (
          <img src={profile.avatar} alt="" className="pm-avatar-img" />
        ) : (
          <span className="pm-avatar-fallback">{initial}</span>
        )}
      </button>

      {menuOpen && (
        <div className="pm-menu">
          <p className="pm-menu-name" style={{ textTransform: "capitalize" }}>{displayName}</p>
          <button className="pm-menu-item" onClick={() => { setMenuOpen(false); setModalOpen(true); }}>
            Edit Profile
          </button>
          <button className="pm-menu-item pm-menu-item--danger" onClick={() => { setMenuOpen(false); onLogout(); }}>
            Log out
          </button>
        </div>
      )}

      {modalOpen && (
        <ProfileModal
          profile={profile}
          onClose={() => setModalOpen(false)}
          onSaved={(updated) => setProfile(prev => ({ ...prev, ...updated }))}
        />
      )}
    </div>
  );
}
