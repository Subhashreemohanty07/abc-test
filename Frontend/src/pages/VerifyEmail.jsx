
import { useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";


const API_URL = import.meta.env.VITE_API_URL;
const BRAND_LOGO_URL = import.meta.env.VITE_BRAND_LOGO_URL;

console.log("Logo URL:", BRAND_LOGO_URL);

function VerifyEmail() {

  const [searchParams] = useSearchParams();

  const token = searchParams.get("token");
  const verificationEmail = searchParams.get("email") || "";

  // Verification states
  const [message, setMessage] = useState(
    "Verifying your email..."
  );

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);

  // Resend verification states
  const [email, setEmail] = useState(verificationEmail);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [countdown, setCountdown] = useState(0);

  // Prevent duplicate verification requests
  const verificationRequest = useRef(null);

  // ==========================================
  // VERIFY EMAIL
  // ==========================================

  useEffect(() => {

    let active = true;

    setEmail(verificationEmail);
    setLoading(true);
    setSuccess(false);
    setResendMessage("");
    setResendError("");

    if (!token || !verificationEmail) {
      setMessage("Invalid verification link.");
      setLoading(false);
      return;
    }

    const requestKey = `${verificationEmail}:${token}`;

    // Reuse the same request in React StrictMode
    if (
      !verificationRequest.current ||
      verificationRequest.current.key !== requestKey
    ) {

      const request = fetch(
        `${API_URL}/api/auth/verify-email`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json"
          },

          body: JSON.stringify({
            email: verificationEmail,
            token
          })
        }
      ).then(async response => ({
        ok: response.ok,
        data: await response.json()
      }));

      verificationRequest.current = {
        key: requestKey,
        promise: request
      };
    }

    const verifyEmail = async () => {
      try {

        const { ok, data } =
          await verificationRequest.current.promise;

        if (!active) return;

        setMessage(
          data.message ||
          "Unable to verify your email."
        );

        setSuccess(ok);

      } catch (error) {

        if (!active) return;

        setMessage(
          "Something went wrong. Please try again."
        );

        setSuccess(false);

      } finally {

        if (active) {
          setLoading(false);
        }
      }
    };

    verifyEmail();

    return () => {
      active = false;
    };

  }, [token, verificationEmail]);


  // ==========================================
  // 60-SECOND COUNTDOWN
  // ==========================================

  useEffect(() => {

    const updateCountdown = () => {

      const remaining = Math.max(
        0,
        Math.ceil(
          (cooldownUntil - Date.now()) / 1000
        )
      );

      setCountdown(remaining);
    };

    updateCountdown();

    if (cooldownUntil <= Date.now()) {
      return;
    }

    const timer = setInterval(
      updateCountdown,
      1000
    );

    return () => clearInterval(timer);

  }, [cooldownUntil]);


  // ==========================================
  // RESEND VERIFICATION EMAIL
  // ==========================================

  const handleResendVerification = async (event) => {

    event.preventDefault();

    if (
      resending ||
      Date.now() < cooldownUntil
    ) {
      return;
    }

    setResendMessage("");
    setResendError("");

    const normalizedEmail =
      email.trim().toLowerCase();

    // Validate email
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

      // Generic response from backend
      setResendMessage(
        data.message ||
        "If an eligible unverified account exists, a verification email will be sent."
      );

      // Start 60-second cooldown
      setCountdown(60);
      setCooldownUntil(Date.now() + 60000);

    } catch (error) {

      setResendError(
        "Something went wrong. Please try again."
      );

    } finally {

      setResending(false);

    }
  };


  // ==========================================
  // VERIFICATION PAGE UI
  // ==========================================

  return (

    <div
      className="container d-flex justify-content-center align-items-center py-5"
      style={{ minHeight: "90vh" }}
    >

      <div
        className="card shadow border-0 rounded-4 w-100"
        style={{ maxWidth: "480px" }}
      >

        {/* LOGO SECTION */}
        <div className="text-center p-3 border-bottom">

          <Link to="/" className="text-decoration-none">
            <img
              src={BRAND_LOGO_URL}
              alt="Sabkoo"
              className="img-fluid"
              style={{
                width: "180px",
                height: "auto",
                objectFit: "contain"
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


        {/* MAIN CONTENT */}

        <div className="card-body p-4 p-md-5 text-center">

          <h3 className="fw-bold mb-4">
            Email Verification
          </h3>


          {/* LOADING STATE */}

          {loading && (

            <div role="status">

              <div
                className="spinner-border mb-3"
                style={{ color: "#087f85" }}
              />

              <p className="text-body-secondary mb-0">
                Verifying your email address...
              </p>

            </div>

          )}


          {/* SUCCESS STATE */}

          {!loading && success && (

            <>

              <div
                className="rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center mx-auto mb-3"
                style={{
                  width: "70px",
                  height: "70px",
                  fontSize: "36px"
                }}
              >
                &#10003;
              </div>

              <h4 className="text-success fw-bold mb-3">
                Email Verified!
              </h4>

              <p className="text-body-secondary">
                {message}
              </p>

              <p className="text-body-secondary small">
                Your Sabkoo account is now ready.
                Sign in to start exploring.
              </p>

              <Link
                to="/signin"
                className="btn text-white w-100 py-2 fw-semibold mt-3"
                style={{
                  backgroundColor: "#087f85"
                }}
              >
                Go to Sign In
              </Link>

            </>

          )}


          {/* FAILED OR EXPIRED VERIFICATION */}

          {!loading && !success && (

            <>

              <div
                className="rounded-circle bg-warning-subtle text-warning-emphasis d-flex align-items-center justify-content-center mx-auto mb-3"
                style={{
                  width: "70px",
                  height: "70px",
                  fontSize: "36px"
                }}
              >
                !
              </div>

              <h4 className="fw-bold mb-3">
                Verification Unsuccessful
              </h4>

              <div
                className="alert alert-warning small"
                role="alert"
              >
                {message}
              </div>

              <p className="text-body-secondary small">
                Enter your registered email address
                to request a new verification link.
              </p>


              {/* RESEND FORM */}

              <form onSubmit={handleResendVerification}>

                <div className="mb-3 text-start">

                  <label
                    htmlFor="verificationEmail"
                    className="form-label fw-semibold"
                  >
                    Email address
                  </label>

                  <input
                    id="verificationEmail"
                    type="email"
                    className="form-control py-2"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(event) =>
                      setEmail(event.target.value)
                    }
                    disabled={resending}
                    required
                  />

                </div>


                {/* RESEND ERROR */}

                {resendError && (

                  <div
                    className="alert alert-danger small"
                    role="alert"
                  >
                    {resendError}
                  </div>

                )}


                {/* RESEND RESPONSE */}

                {resendMessage && (

                  <div
                    className="alert alert-info small"
                    role="status"
                  >
                    {resendMessage}
                  </div>

                )}


                {/* RESEND BUTTON */}

                <button
                  type="submit"
                  className="btn text-white w-100 py-2 fw-semibold"
                  style={{
                    backgroundColor: "#087f85"
                  }}
                  disabled={
                    resending ||
                    countdown > 0
                  }
                >

                  {resending ? (

                    <>

                      <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                      />

                      Sending...

                    </>

                  ) : countdown > 0 ? (

                    `Resend in ${countdown}s`

                  ) : (

                    "Resend Verification Email"

                  )}

                </button>

              </form>


              {/* EXPIRY INFORMATION */}

              <p className="small text-body-secondary mt-3 mb-4">
                The new verification link will be
                valid for up to 1 hour.
              </p>


              {/* SIGN IN BUTTON */}

              <Link
                to="/signin"
                className="btn btn-outline-secondary w-100 py-2"
              >
                Back to Sign In
              </Link>

            </>

          )}

        </div>


        {/* FOOTER */}

        <div className="card-footer bg-body-tertiary text-center border-top py-3 rounded-bottom-4">

          <a
            href="https://www.sabkoo.com"
            className="text-decoration-none fw-semibold small"
            style={{ color: "#087f85" }}
          >
            www.sabkoo.com
          </a>

          <p className="small text-body-secondary mt-2 mb-1">
            Fashion for Everyone.
          </p>

          <p className="small text-body-secondary mb-0">
            &copy; {new Date().getFullYear()} Sabkoo.
            All rights reserved.
          </p>

        </div>

      </div>

    </div>

  );
}

export default VerifyEmail;
