
import { useEffect, useState } from "react";
import { signinUser } from "../services/authService";
import { Link, useNavigate, useLocation } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL;
const BRAND_LOGO_URL = import.meta.env.VITE_BRAND_LOGO_URL;

function Signin() {

  // Sign-in states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Verification states
  const [showResend, setShowResend] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  // Countdown states
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [countdown, setCountdown] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from;


  // ==========================================
  // 60-SECOND COUNTDOWN
  // ==========================================

  useEffect(() => {

    if (!cooldownUntil) return;

    const updateCountdown = () => {

      const remaining = Math.max(
        0,
        Math.ceil((cooldownUntil - Date.now()) / 1000)
      );

      setCountdown(remaining);

      if (remaining === 0) {
        setCooldownUntil(0);
      }
    };

    updateCountdown();

    const timer = setInterval(updateCountdown, 1000);

    return () => clearInterval(timer);

  }, [cooldownUntil]);


  // ==========================================
  // SIGN IN
  // ==========================================

  async function handleSubmit(event) {

    event.preventDefault();

    if (loading || resending) return;

    setMessage("");
    setShowResend(false);
    setResendMessage("");
    setResendError("");
    setLoading(true);

    const normalizedEmail = email.trim().toLowerCase();

    try {

      const data = await signinUser(
        normalizedEmail,
        password
      );

      // Save JWT token
      localStorage.setItem("token", data.token);

      // Save user details
      localStorage.setItem(
        "user",
        JSON.stringify(data.user)
      );

      // Redirect customer back to checkout
      if (
        data.user.role === "customer" &&
        redirectTo === "/checkout"
      ) {
        navigate("/checkout", { replace: true });
        return;
      }

      // Role-based navigation
      if (data.user.role === "admin") {

        navigate("/admin-dashboard", {
          replace: true
        });

      } else if (data.user.role === "vendor") {

        navigate("/vendor-dashboard", {
          replace: true
        });

      } else {

        navigate("/", {
          replace: true
        });

      }

    } catch (error) {

      const errorMessage =
        error.message || "Unable to sign in.";

      setMessage(errorMessage);

      // Check whether email verification is required
      if (
        error.code === "EMAIL_NOT_VERIFIED" ||
        error.code === "VERIFICATION_REQUIRED" ||
        /please verify your email|email not verified|email is not verified/i.test(
          errorMessage
        )
      ) {

        setVerificationEmail(normalizedEmail);
        setShowResend(true);

      }

    } finally {

      setLoading(false);

    }
  }


  // ==========================================
  // RESEND VERIFICATION EMAIL
  // ==========================================

  async function handleResendVerification() {

    if (
      resending ||
      loading ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setResendMessage("");
    setResendError("");

    const normalizedEmail =
      verificationEmail.trim().toLowerCase();

    if (
      !normalizedEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        normalizedEmail
      )
    ) {

      setResendError(
        "Please enter a valid email address."
      );

      return;
    }

    try {

      setResending(true);

      const response = await fetch(
        `${API_URL}/api/auth/resend-verification`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email: normalizedEmail
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {

        setResendError(
          data.message ||
          "Unable to resend verification email."
        );

        return;
      }

      setResendMessage(
        data.message ||
        "Please check your inbox or spam folder for a verification link."
      );

      // Start 60-second countdown
      setCountdown(60);
      setCooldownUntil(Date.now() + 60000);

    } catch (error) {

      setResendError(
        "Something went wrong. Please try again."
      );

    } finally {

      setResending(false);

    }
  }


  // ==========================================
  // EMAIL CHANGE
  // ==========================================

  function handleEmailChange(event) {

    setEmail(event.target.value);

    setMessage("");
    setShowResend(false);
    setVerificationEmail("");
    setResendMessage("");
    setResendError("");

  }


  // ==========================================
  // SIGN IN UI
  // ==========================================

  return (

    <div
      className="container-fluid min-vh-100 d-flex justify-content-center align-items-center py-4 px-3"
      style={{
        backgroundColor: "var(--bs-tertiary-bg)"
      }}
    >

      <div
        className="card bg-body shadow-sm border-0 p-3 p-md-4"
        style={{
          maxWidth: "440px",
          width: "100%",
          borderRadius: "18px",
        }}
      >

        <div className="card-body">


          {/* LOGO */}

          <div className="text-center mb-3">

            <Link
              to="/"
              className="text-decoration-none"
            >

              <img
                src={BRAND_LOGO_URL}
                alt="Sabkoo"
                style={{
                  width: "220px",
                  maxWidth: "100%",
                  height: "auto",
                }}
              />

            </Link>

            <p
              className="text-body-secondary fw-semibold mb-0"
              style={{
                fontSize: "8px",
                letterSpacing: "1px",
                lineHeight: "1.2"
              }}
            >
              MARKETPLACE FOR COMMUNITY
            </p>

          </div>


          {/* HEADING */}

          <h3
            className="text-center fw-bold mb-2"
            style={{
              color: "var(--bs-info-text-emphasis)"
            }}
          >
            Welcome Back!
          </h3>

          <p className="text-center text-body-secondary mb-4">
            Sign in to continue
          </p>


          {/* SIGN IN FORM */}

          <form onSubmit={handleSubmit}>


            {/* EMAIL */}

            <div className="mb-3">

              <label
                htmlFor="email"
                className="form-label fw-semibold"
              >
                Email address
              </label>

              <input
                id="email"
                type="email"
                className="form-control rounded-3 py-2"
                placeholder="Enter your email"
                value={email}
                onChange={handleEmailChange}
                autoComplete="email"
                disabled={loading || resending}
                required
              />

            </div>


            {/* PASSWORD */}

            <div className="mb-3">

              <label
                htmlFor="password"
                className="form-label fw-semibold"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                className="form-control rounded-3 py-2"
                placeholder="Enter your password"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                autoComplete="current-password"
                disabled={loading || resending}
                required
              />

            </div>


            {/* FORGOT PASSWORD */}

            <div className="text-end mb-3">

              <Link
                to="/forget-password"
                className="text-decoration-none small fw-semibold"
                style={{
                  color: "var(--bs-info-text-emphasis)"
                }}
              >
                Forgot Password?
              </Link>

            </div>


            {/* SIGN IN BUTTON */}

            <button
              type="submit"
              className="btn w-100 text-white fw-semibold py-2 rounded-3"
              style={{
                backgroundColor: "#087F80"
              }}
              disabled={loading || resending}
            >

              {loading ? (

                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    aria-hidden="true"
                  />

                  Signing in...
                </>

              ) : (

                "Sign In"

              )}

            </button>

          </form>


          {/* NORMAL SIGN IN ERROR */}

          {message && !showResend && (

            <div
              className="alert alert-danger mt-3 mb-0 small"
              role="alert"
            >
              {message}
            </div>

          )}


          {/* Email Not Verified Section */}
          {showResend && (
            <div className="alert alert-warning mt-3 mb-0">

              <h6 className="fw-bold mb-2">
                Email Not Verified
              </h6>

              <p className="small mb-3">
                Please verify your email to sign in.
                Request a new link if needed.
              </p>

              <button
                type="button"
                className="btn w-100 text-white fw-semibold py-2 rounded-3"
                style={{ backgroundColor: "#087F80" }}
                onClick={handleResendVerification}
                disabled={resending || loading || countdown > 0}
              >
                {resending
                  ? "Sending..."
                  : countdown > 0
                  ? `Resend in ${countdown}s`
                  : "Resend Verification Email"}
              </button>

            </div>
          )}


          {/* RESEND SUCCESS RESPONSE */}

          {resendMessage && (

            <div
              className="alert alert-info mt-3 mb-0 small"
              role="status"
            >
              {resendMessage}
            </div>

          )}


          {/* RESEND ERROR */}

          {resendError && (

            <div
              className="alert alert-danger mt-3 mb-0 small"
              role="alert"
            >
              {resendError}
            </div>

          )}


          {/* SIGN UP LINK */}

          <p className="text-center mt-4 mb-0">

            Don't have an account?{" "}

            <Link
              to="/signup"
              className="text-decoration-none fw-semibold"
              style={{
                color: "var(--bs-info-text-emphasis)"
              }}
            >
              Sign Up
            </Link>

          </p>

        </div>

      </div>

    </div>

  );
}

export default Signin;
