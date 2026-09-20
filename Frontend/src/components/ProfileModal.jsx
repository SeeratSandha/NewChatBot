// Profile settings modal — avatar upload, username, password change.
// Opened from ProfileMenu's "Edit Profile" item.
import { useState, useRef } from "react";
import { auth } from "../firebase";
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from "firebase/auth";
import { updateProfile as saveProfile } from "../api/user";

// Crops/resizes any uploaded image to a square so it always looks good as a
// circular avatar, regardless of the source photo's shape.
function fileToSquareDataUrl(file, size = 256) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Could not read that image"));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error("Could not read that file"));
    reader.readAsDataURL(file);
  });
}

export default function ProfileModal({ profile, onClose, onSaved }) {
  const [avatar, setAvatar] = useState(profile.avatar);
  const [displayName, setDisplayName] = useState(profile.displayName || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState(null);

  const fileInputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToSquareDataUrl(file);
      setAvatar(dataUrl);
    } catch (err) {
      setProfileMsg({ type: "error", text: err.message });
    }
  };

  // Removal takes effect immediately (persisted + pushed up to the navbar)
  // rather than waiting on "Save Profile" — otherwise closing the modal or
  // glancing at the avatar button behind it without saving first makes it
  // look like nothing happened, when really the old photo is still live
  // everywhere else on the site.
  const handleRemovePhoto = async () => {
    setAvatar(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setProfileMsg(null);
    const ok = await saveProfile({ displayName: displayName.trim(), avatar: null });
    if (ok) {
      onSaved({ displayName: displayName.trim(), avatar: null });
      setProfileMsg({ type: "success", text: "Photo removed." });
    } else {
      setProfileMsg({ type: "error", text: "Couldn't remove your photo. Try again." });
    }
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setProfileMsg(null);
    const ok = await saveProfile({ displayName: displayName.trim(), avatar });
    setSavingProfile(false);
    if (ok) {
      setProfileMsg({ type: "success", text: "Profile saved." });
      onSaved({ displayName: displayName.trim(), avatar });
    } else {
      setProfileMsg({ type: "error", text: "Couldn't save your profile. Try again." });
    }
  };

  const handleChangePassword = async () => {
    setPasswordMsg(null);
    if (!currentPassword || !newPassword) {
      setPasswordMsg({ type: "error", text: "Fill in your current and new password." });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ type: "error", text: "New password must be at least 6 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: "error", text: "New passwords don't match." });
      return;
    }
    setSavingPassword(true);
    try {
      const user = auth.currentUser;
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);
      setPasswordMsg({ type: "success", text: "Password updated." });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (err) {
      const friendly = err.code === "auth/wrong-password" || err.code === "auth/invalid-credential"
        ? "Current password is incorrect."
        : "Couldn't update your password. Try again.";
      setPasswordMsg({ type: "error", text: friendly });
    }
    setSavingPassword(false);
  };

  return (
    <div className="pm-overlay" onClick={onClose}>
      <div className="pm-modal" onClick={e => e.stopPropagation()}>
        <div className="pm-modal-head">
          <h2 className="pm-modal-title">Your Profile</h2>
          <button className="pm-close-btn" onClick={onClose}>×</button>
        </div>

        {/* Avatar + username */}
        <section className="pm-section">
          <div className="pm-avatar-row">
            <div className="pm-avatar-preview">
              {avatar ? <img src={avatar} alt="" /> : <span>{(displayName || "?").charAt(0).toUpperCase()}</span>}
            </div>
            <div>
              <div className="pm-avatar-actions">
                <button className="pm-secondary-btn" onClick={() => fileInputRef.current?.click()}>Change Photo</button>
                {avatar && (
                  <button className="pm-remove-btn" onClick={handleRemovePhoto}>Remove Photo</button>
                )}
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFile} />
              <p className="pm-hint">Automatically cropped to fit.</p>
            </div>
          </div>

          <label className="pm-label">Username</label>
          <input
            className="pm-input"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="How should Nexi address you?"
            maxLength={40}
          />

          {profileMsg && <p className={`pm-msg pm-msg--${profileMsg.type}`}>{profileMsg.text}</p>}
          <button className="pm-primary-btn" onClick={handleSaveProfile} disabled={savingProfile}>
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </section>

        {/* Password */}
        <section className="pm-section">
          <label className="pm-label">Change Password</label>
          <input
            className="pm-input"
            type="password"
            placeholder="Current password"
            value={currentPassword}
            onChange={e => setCurrentPassword(e.target.value)}
          />
          <input
            className="pm-input"
            type="password"
            placeholder="New password"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
          />
          <input
            className="pm-input"
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={e => setConfirmPassword(e.target.value)}
          />
          {passwordMsg && <p className={`pm-msg pm-msg--${passwordMsg.type}`}>{passwordMsg.text}</p>}
          <button className="pm-primary-btn" onClick={handleChangePassword} disabled={savingPassword}>
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </section>
      </div>
    </div>
  );
}
