import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;

// ROLE-BASED PROFILE THEMES
const PROFILE_THEMES = {
  admin: {
    primary: "#2563EB",
    gradient: "linear-gradient(180deg, #3B82F6, #1D4ED8)",
    light: "#EFF6FF",
    border: "#DBEAFE",
    text: "#1E40AF",
  },

  vendor: {
    primary: "#D93620",
    gradient: "linear-gradient(180deg, #E65A20, #D93620)",
    light: "#FFF1EB",
    border: "#F4DCD3",
    text: "#D93620",
  },

  customer: {
    primary: "#087F80",
    gradient: "linear-gradient(180deg, #0D9488, #087F80)",
    light: "#EEF8F7",
    border: "#CDEBE7",
    text: "#087F80",
  },
};

function ProfileDetails({
  user,
  role = "customer",
  onProfileUpdated,
}) {
  const displayName = user?.name || "User";
  const displayEmail = user?.email || "Not available";
  const displayRole = user?.role || role;
  const isAdmin = displayRole === "admin";

  // Select theme according to user role
  const theme =
    PROFILE_THEMES[displayRole] ||
    PROFILE_THEMES.customer;

  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteError, setInviteError] = useState("");

  // UPDATE ADMIN NAME
  const handleSaveName = async (event) => {
    event.preventDefault();

    if (!isAdmin || saving) return;

    const name = newName.trim();

    if (name.length < 2 || name.length > 60) {
      setProfileError(
        "Name must contain between 2 and 60 characters."
      );
      return;
    }

    try {
      setSaving(true);
      setProfileError("");
      setProfileMessage("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/profile`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update name."
        );
      }

      if (onProfileUpdated) {
        onProfileUpdated(data.admin);
      } else {
        let existingUser = {};

        try {
          existingUser = JSON.parse(
            localStorage.getItem("user") || "{}"
          ) || {};
        } catch {
          existingUser = {};
        }

        localStorage.setItem(
          "user",
          JSON.stringify({
            ...existingUser,
            ...data.admin,
          })
        );

        window.dispatchEvent(new Event("authUpdated"));
      }

      setIsEditing(false);
      setProfileMessage("Name updated successfully!");
    } catch (error) {
      setProfileError(
        error.message || "Unable to update name."
      );
    } finally {
      setSaving(false);
    }
  };

  // INVITE NEW ADMIN
  const handleInviteAdmin = async (event) => {
    event.preventDefault();

    if (!isAdmin || inviting) return;

    const email = inviteEmail.trim().toLowerCase();

    if (!email) {
      setInviteError("Please enter an email address.");
      return;
    }

    try {
      setInviting(true);
      setInviteError("");
      setInviteMessage("");

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/api/admin/invite`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send invitation."
        );
      }

      setInviteMessage(
        data.message || "Invitation sent successfully."
      );

      setInviteEmail("");
    } catch (error) {
      setInviteError(
        error.message || "Unable to send invitation."
      );
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="container-fluid px-0 text-start">

      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-3 p-md-4">

          {/* PROFILE HEADER */}
          <div className="d-flex flex-column flex-sm-row align-items-center align-items-sm-start gap-3 text-center text-sm-start">

            {/* PROFILE AVATAR */}
            <div
              className="rounded-circle d-flex justify-content-center align-items-center text-white fw-bold flex-shrink-0"
              style={{
                width: "76px",
                height: "76px",
                background: theme.gradient,
                fontSize: "30px",
              }}
            >
              {displayName.charAt(0).toUpperCase()}
            </div>

            {/* PROFILE INFORMATION */}
            <div className="flex-grow-1 w-100">

              {isAdmin && isEditing ? (

                <form
                  onSubmit={handleSaveName}
                  className="mb-2"
                >
                  <div className="d-flex flex-wrap gap-2 align-items-center justify-content-center justify-content-sm-start">

                    <input
                      type="text"
                      className="form-control rounded-3"
                      style={{ maxWidth: "280px" }}
                      value={newName}
                      minLength={2}
                      maxLength={60}
                      onChange={(e) =>
                        setNewName(e.target.value)
                      }
                      required
                      autoFocus
                      disabled={saving}
                      aria-label="Profile name"
                    />

                    {/* SAVE BUTTON */}
                    <button
                      type="submit"
                      className="btn btn-sm text-white rounded-2 px-3"
                      style={{
                        background: theme.gradient,
                        borderColor: theme.primary,
                      }}
                      disabled={saving}
                    >
                      {saving ? "Saving..." : "Save"}
                    </button>

                    {/* CANCEL BUTTON */}
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary rounded-2"
                      disabled={saving}
                      onClick={() => {
                        setIsEditing(false);
                        setProfileError("");
                      }}
                    >
                      Cancel
                    </button>

                  </div>
                </form>

              ) : (

                <div className="d-flex flex-wrap justify-content-center justify-content-sm-start align-items-center gap-3 mb-1">

                  <h4 className="fw-bold mb-0 text-break">
                    {displayName}
                  </h4>

                  {/* EDIT BUTTON - ADMIN ONLY */}
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-sm rounded-2"
                      style={{
                        color: theme.primary,
                        backgroundColor: theme.light,
                        border: `1px solid ${theme.border}`,
                      }}
                      onClick={() => {
                        setNewName(displayName);
                        setProfileError("");
                        setProfileMessage("");
                        setIsEditing(true);
                      }}
                    >
                      <i className="bi bi-pencil-square me-1"></i>
                      Edit
                    </button>
                  )}

                </div>

              )}

              {/* EMAIL ADDRESS */}
              <p className="text-secondary mb-2 text-break">
                {displayEmail}
              </p>

              {/* ROLE BADGE */}
              <span
                className="badge rounded-pill px-3 py-2 text-capitalize"
                style={{
                  backgroundColor: theme.light,
                  color: theme.text,
                }}
              >
                <i className="bi bi-shield-check me-1"></i>
                {displayRole}
              </span>

              {/* PROFILE SUCCESS MESSAGE */}
              {profileMessage && (
                <div
                  className="alert alert-success mt-3 mb-0 py-2"
                  role="status"
                >
                  {profileMessage}
                </div>
              )}

              {/* PROFILE ERROR MESSAGE */}
              {profileError && (
                <div
                  className="alert alert-danger mt-3 mb-0 py-2"
                  role="alert"
                >
                  {profileError}
                </div>
              )}

            </div>
          </div>

          {/* OPTIONAL PROFILE DETAILS */}
          {(user?.phone ||
            user?.mobile ||
            user?.createdAt) && (

            <div className="mt-4 pt-3 border-top">

              {(user?.phone || user?.mobile) && (
                <p className="mb-2 text-secondary">
                  <i
                    className="bi bi-telephone me-2"
                    style={{ color: theme.primary }}
                  ></i>

                  {user.phone || user.mobile}
                </p>
              )}

              {user?.createdAt && (
                <p className="mb-0 text-secondary">
                  <i
                    className="bi bi-calendar-check me-2"
                    style={{ color: theme.primary }}
                  ></i>

                  Member since{" "}
                  {new Date(
                    user.createdAt
                  ).toLocaleDateString("en-IN")}
                </p>
              )}

            </div>

          )}

          {/* ADMIN INVITATION SECTION */}
          {isAdmin && (

            <div className="mt-4 pt-4 border-top">

              {/* INVITATION HEADER */}
              <div
                className="d-flex align-items-center gap-3 rounded-4 p-3 p-md-4 mb-4"
                style={{
                  backgroundColor: theme.light,
                  border: `1px solid ${theme.border}`,
                }}
              >

                <div
                  className="rounded-3 d-flex align-items-center justify-content-center flex-shrink-0 text-white"
                  style={{
                    width: "58px",
                    height: "58px",
                    background: theme.gradient,
                    boxShadow:
                      "0 4px 10px rgba(37,99,235,0.18)",
                  }}
                >
                  <i className="bi bi-envelope-plus fs-3"></i>
                </div>

                <div>
                  <h5
                    className="fw-bold mb-1"
                    style={{ color: "#162238" }}
                  >
                    Invite New Admin
                  </h5>

                  <p
                    className="small mb-0"
                    style={{ color: "#64748B" }}
                  >
                    Send an invitation to add another
                    administrator to your store.
                  </p>
                </div>

              </div>

              {/* INVITATION FORM */}
              <form onSubmit={handleInviteAdmin}>

                <div className="row g-3 align-items-end">

                  {/* EMAIL INPUT */}
                  <div className="col-12 col-md-8">

                    <label
                      htmlFor="adminInviteEmail"
                      className="form-label fw-semibold"
                    >
                      Email Address
                    </label>

                    <input
                      id="adminInviteEmail"
                      type="email"
                      className="form-control rounded-3 py-2"
                      placeholder="Enter new admin email"
                      value={inviteEmail}
                      onChange={(e) => {
                        setInviteEmail(e.target.value);
                        setInviteError("");
                        setInviteMessage("");
                      }}
                      required
                      disabled={inviting}
                    />

                  </div>

                  {/* SEND INVITATION BUTTON */}
                  <div className="col-12 col-md-4">

                    <button
                      type="submit"
                      className="btn text-white fw-semibold w-100 rounded-3 py-2"
                      style={{
                        background: theme.gradient,
                        border: `1px solid ${theme.primary}`,
                        boxShadow:
                          "0 4px 10px rgba(37,99,235,0.15)",
                      }}
                      disabled={inviting}
                    >

                      {inviting ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Sending...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-send me-2"></i>
                          Send Invitation
                        </>
                      )}

                    </button>

                  </div>

                </div>

                {/* INVITATION SUCCESS MESSAGE */}
                {inviteMessage && (
                  <div
                    className="alert alert-success mt-3 mb-0"
                    role="status"
                  >
                    {inviteMessage}
                  </div>
                )}

                {/* INVITATION ERROR MESSAGE */}
                {inviteError && (
                  <div
                    className="alert alert-danger mt-3 mb-0"
                    role="alert"
                  >
                    {inviteError}
                  </div>
                )}

                {/* INVITATION EXPIRY INFORMATION */}
                <div
                  className="rounded-3 p-3 mt-4 small d-flex align-items-start gap-2"
                  style={{
                    backgroundColor: theme.light,
                    border: `1px solid ${theme.border}`,
                    color: theme.text,
                  }}
                >
                  <i className="bi bi-info-circle flex-shrink-0"></i>

                  <span>
                    Invitation links expire after 24 hours.
                  </span>
                </div>

              </form>

            </div>

          )}

        </div>
      </div>

    </div>
  );
}

export default ProfileDetails;