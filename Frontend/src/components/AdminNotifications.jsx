import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;

function AdminNotifications() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleSend = async (e) => {
    e.preventDefault();

    if (sending) return;

    if (!title.trim() || !message.trim()) {
      setError("Please enter a title and message.");
      return;
    }

    const confirmed = window.confirm(
      "Send this notification to ALL customers by bell and email?"
    );

    if (!confirmed) return;

    try {
      setSending(true);
      setError("");
      setResult(null);

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error(
          "Admin login required. Please log in again."
        );
      }

      const response = await fetch(
        `${API_URL}/api/notifications/admin/send`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            title: title.trim(),
            message: message.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to send notification."
        );
      }

      setResult(data);
      setTitle("");
      setMessage("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container-fluid px-0 text-start">

      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-3 p-md-4">

          {/* NOTIFICATION HEADER */}
          <div
            className="d-flex align-items-center gap-3 rounded-4 p-3 p-md-4 mb-4"
            style={{
              backgroundColor: "#EFF6FF",
              border: "1px solid #DBEAFE",
            }}
          >
            <div
              className="rounded-3 p-3 text-white flex-shrink-0"
              style={{
                background:
                  "linear-gradient(180deg, #3B82F6, #1D4ED8)",
                boxShadow:
                  "0 4px 10px rgba(37,99,235,0.18)",
              }}
            >
              <i className="bi bi-megaphone-fill fs-3"></i>
            </div>

            <div>
              <h4
                className="fw-bold mb-1"
                style={{ color: "#162238" }}
              >
                Create Notification
              </h4>

              <p className="text-secondary small mb-0">
                Create announcements and send them to all
                customers.
              </p>
            </div>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div
              className="alert alert-danger rounded-3"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* SUCCESS MESSAGE */}
          {result && (
            <div
              className="alert alert-success rounded-3"
              role="status"
            >
              <strong>
                <i className="bi bi-check-circle-fill me-2"></i>
                Notification processing completed!
              </strong>

              <div className="mt-2">
                Total customers: {result.totalCustomers}
              </div>

              <div>
                Bell notifications:{" "}
                {result.notificationsCreated}
              </div>

              <div>
                Emails accepted: {result.emailsSent}
              </div>
            </div>
          )}

          {/* NOTIFICATION FORM */}
          <form onSubmit={handleSend}>

            {/* TITLE */}
            <div className="mb-3">
              <label
                htmlFor="notificationTitle"
                className="form-label fw-semibold"
              >
                Notification Title
              </label>

              <input
                id="notificationTitle"
                type="text"
                className="form-control rounded-3 py-2"
                placeholder="e.g. New Year Special Sale!"
                value={title}
                maxLength={120}
                onChange={(e) => setTitle(e.target.value)}
                disabled={sending}
                required
              />

              <div className="text-end small text-secondary mt-1">
                {title.length}/120
              </div>
            </div>

            {/* MESSAGE */}
            <div className="mb-4">
              <label
                htmlFor="notificationMessage"
                className="form-label fw-semibold"
              >
                Notification Message
              </label>

              <textarea
                id="notificationMessage"
                className="form-control rounded-3 py-2"
                rows={5}
                placeholder="Write your announcement..."
                value={message}
                maxLength={1000}
                onChange={(e) => setMessage(e.target.value)}
                disabled={sending}
                required
              />

              <div className="text-end small text-secondary mt-1">
                {message.length}/1000
              </div>
            </div>

            {/* INFORMATION */}
            <div
              className="rounded-3 p-3 small mb-4 d-flex align-items-start gap-2"
              style={{
                backgroundColor: "#EFF6FF",
                border: "1px solid #DBEAFE",
                color: "#1E3A8A",
              }}
            >
              <i className="bi bi-info-circle flex-shrink-0"></i>

              <span>
                This announcement will create a bell notification
                for all registered customers and attempt to send
                an email to each customer with an email address.
              </span>
            </div>

            {/* SEND BUTTON */}
            <button
              type="submit"
              className="btn text-white fw-semibold px-4 py-2 rounded-3"
              style={{
                background:
                  "linear-gradient(180deg, #3B82F6, #1D4ED8)",
                border: "1px solid #2563EB",
                boxShadow:
                  "0 4px 10px rgba(37,99,235,0.15)",
              }}
              disabled={sending}
            >
              {sending ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Sending...
                </>
              ) : (
                <>
                  <i className="bi bi-send-fill me-2" />
                  Send to All Customers
                </>
              )}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}

export default AdminNotifications;