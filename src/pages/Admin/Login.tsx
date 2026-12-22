
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginAdmin } from "../../services/authService";

export default function AdminLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await loginAdmin(email, password);

      if (response.success) {
        navigate("/admin/dashboard");
      } else {
        setError(response.message || "Invalid login credentials.");
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to connect to server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="summit-login-page">
      <div className="summit-login-wrapper">

        {/* LEFT BRANDING SECTION */}
        <div className="summit-login-brand">
          <div className="brand-content">

            <div className="brand-logo">
              <div className="brand-logo-icon">AI</div>

              <div>
                <h2>AI INNOVATION</h2>
                <span>SUMMIT 2026</span>
              </div>
            </div>

            <div className="brand-message">

              <h1>
                Welcome to the
                <br />
                Future of
                <br />
                <span>Artificial Intelligence.</span>
              </h1>

              <p>
                Manage registrations, monitor event activities,
                and access your AI Innovation Summit administration
                dashboard from one secure place.
              </p>

              {/* LIVE DATE AND TIME */}
              <div className="brand-highlights">
                <div>

                  <strong>
                    {currentTime.toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                      hour12: true,
                    })}
                  </strong>

                  <span className="live-date">
                    {currentTime.toLocaleDateString("en-IN", {
                      weekday: "long",
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* RIGHT LOGIN SECTION */}
        <div className="summit-login-form-section">
          <div className="login-form-container">

            {/* MOBILE BRANDING */}
            <div className="mobile-brand">
              <div className="brand-logo-icon">AI</div>

              <div>
                <h2>AI INNOVATION</h2>
                <span>SUMMIT 2026</span>
              </div>
            </div>

            <div className="login-heading">

              <h1>Admin Login</h1>

              <p>
                Welcome back! Please enter your credentials
                to access the admin dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit}>

              {/* EMAIL */}
              <div className="login-field">
                <label htmlFor="admin-email">
                  Email Address
                </label>

                <div className="login-input-wrapper">
                  <svg viewBox="0 0 24 24" fill="none">
                    <path
                      d="M4 6H20V18H4V6Z"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4 7L12 13L20 7"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinejoin="round"
                    />
                  </svg>

                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="login-field">
                <label htmlFor="admin-password">
                  Password
                </label>

                <div className="login-input-wrapper">
                  <svg viewBox="0 0 24 24" fill="none">
                    <rect
                      x="5"
                      y="10"
                      width="14"
                      height="11"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M8 10V7A4 4 0 0 1 16 7V10"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                  </svg>

                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* ERROR MESSAGE */}
              {error && (
                <div className="login-error">
                  <span>!</span>
                  {error}
                </div>
              )}

              {/* LOGIN BUTTON */}
              <button
                type="submit"
                className="login-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="login-spinner"></span>
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In to Dashboard
                    <span className="login-arrow">→</span>
                  </>
                )}
              </button>

            </form>

            {/* SECURITY */}
            <div className="login-security">
              <svg viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 3L19 6V11C19 16 16 19 12 21C8 19 5 16 5 11V6L12 3Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M9 12L11 14L15 10"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <span>Secure Admin Access</span>
            </div>

            <div className="login-bottom">
              © 2026 AI Innovation Summit. All rights reserved.
            </div>

          </div>
        </div>

      </div>

      {/* LOGIN PAGE CSS */}
      <style>{`

        .summit-login-page {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 35px;
          box-sizing: border-box;
          background: #f1f5f9;
          font-family: Inter, Arial, sans-serif;
        }

        .summit-login-wrapper {
          width: 100%;
          max-width: 1180px;
          min-height: 550px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          overflow: hidden;
          border-radius: 20px;
          background: #ffffff;
          box-shadow: 0 25px 70px rgba(15, 23, 42, 0.12);
        }

        /* LEFT BRANDING */

        .summit-login-brand {
          background:
            radial-gradient(circle at 90% 10%, rgba(59,130,246,.28), transparent 35%),
            linear-gradient(145deg, #07172f 0%, #102d57 55%, #123d73 100%);
          color: #ffffff;
          padding: 55px 48px;
          display: flex;
        }

        .brand-content {
          width: 100%;
          display: flex;
          flex-direction: column;
        }

        .brand-logo,
        .mobile-brand {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .brand-logo-icon {
          width: 48px;
          height: 48px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 12px;
          background: #ffffff;
          color: #123d73;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: -1px;
        }

        .brand-logo h2,
        .mobile-brand h2 {
          margin: 0;
          font-size: 15px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .brand-logo span,
        .mobile-brand span {
          display: block;
          margin-top: 4px;
          font-size: 11px;
          letter-spacing: 3px;
          opacity: .75;
        }

        .brand-message {
          margin: auto 0;
          padding: 30px 0;
        }

        .brand-tag,
        .login-eyebrow {
          display: inline-block;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #93c5fd;
        }

        .brand-message h1 {
          margin: 22px 0;
          font-size: clamp(35px, 4vw, 40px);
          line-height: 1.2;
          font-weight: 800;
          letter-spacing: -1.5px;
        }

        .brand-message h1 span {
          color: #60a5fa;
        }

        .brand-message p {
          max-width: 390px;
          color: #cbd5e1;
          font-size: 14px;
          line-height: 1.4;
        }

        /* LIVE CLOCK */

        .brand-highlights {
          margin-top: 45px;
        }

        .live-label {
          display: flex;
          align-items: center;
          gap: 9px;
          color: #bfdbfe;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
        }

        .live-dot {
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 10px rgba(34, 197, 94, .8);
          animation: live-pulse 1.5s infinite;
        }

        @keyframes live-pulse {
          50% {
            opacity: .4;
          }
        }

        .brand-highlights strong {
          display: block;
          margin-top: 18px;
          font-size: 20px;
          font-weight: 800;
          letter-spacing: 1px;
          color: #ffffff;
          font-variant-numeric: tabular-nums;
        }

        .brand-highlights .live-date {
          display: block;
          margin-top: 10px;
          font-size: 13px;
          color: #bfdbfe;
        }

        /* RIGHT LOGIN SECTION */

        .summit-login-form-section {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px 65px;
          background: #ffffff;
        }

        .login-form-container {
          width: 100%;
          max-width: 390px;
        }

        .mobile-brand {
          display: none;
        }

        .login-heading {
          margin-bottom: 25px;
        }

        .login-eyebrow {
          color: #2563eb;
        }

        .login-heading h1 {
          margin: 12px 0;
          color: #0f172a;
          font-size: 34px;
          font-weight: 800;
          letter-spacing: -1px;
        }

        .login-heading p {
          margin: 0;
          color: #64748b;
          font-size: 13px;
          line-height: 1.8;
        }

        /* INPUT FIELDS */

        .login-field {
          margin-bottom: 24px;
        }

        .login-field label {
          display: block;
          margin-bottom: 10px;
          color: #334155;
          font-size: 13px;
          font-weight: 700;
        }

        .login-input-wrapper {
          height: 53px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 15px;
          border: 1px solid #dbe2ea;
          border-radius: 9px;
          background: #ffffff;
          transition: border-color .2s, box-shadow .2s;
        }

        .login-input-wrapper:focus-within {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37,99,235,.10);
        }

        .login-input-wrapper svg {
          width: 19px;
          height: 19px;
          flex-shrink: 0;
          color: #94a3b8;
        }

        .login-input-wrapper input {
          flex: 1;
          width: 100%;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: #0f172a;
          font-size: 13px;
          font-family: inherit;
        }

        .login-input-wrapper input::placeholder {
          color: #a1aab8;
        }

        .password-toggle {
          border: none;
          background: transparent;
          color: #2563eb;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          padding: 5px 0 5px 5px;
        }

        /* LOGIN BUTTON */

        .login-submit-btn {
          width: 100%;
          height: 54px;
          margin-top: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          border: none;
          border-radius: 9px;
          background: linear-gradient(110deg, #1d4ed8, #2563eb);
          color: #ffffff;
          font-size: 14px;
          font-weight: 700;
          cursor: pointer;
          transition: transform .2s, box-shadow .2s;
        }

        .login-submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 9px 20px rgba(37,99,235,.25);
        }

        .login-submit-btn:disabled {
          opacity: .7;
          cursor: not-allowed;
        }

        .login-arrow {
          font-size: 20px;
        }

        .login-spinner {
          width: 17px;
          height: 17px;
          border: 2px solid rgba(255,255,255,.4);
          border-top-color: white;
          border-radius: 50%;
          animation: login-spin .7s linear infinite;
        }

        @keyframes login-spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* ERROR */

        .login-error {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px;
          margin-bottom: 15px;
          border-radius: 8px;
          background: #fef2f2;
          color: #dc2626;
          font-size: 12px;
          line-height: 1.5;
        }

        .login-error span {
          width: 19px;
          height: 19px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          border-radius: 50%;
          background: #fee2e2;
          font-weight: 800;
        }

        /* SECURITY & FOOTER */

        .login-security {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 30px;
          color: #64748b;
          font-size: 11px;
        }

        .login-security svg {
          width: 17px;
          height: 17px;
          color: #16a34a;
        }

        .login-bottom {
          margin-top: 55px;
          text-align: center;
          color: #94a3b8;
          font-size: 10px;
          line-height: 1.6;
        }

        /* TABLET */

        @media (max-width: 850px) {
          .summit-login-page {
            padding: 20px;
          }

          .summit-login-wrapper {
            grid-template-columns: .85fr 1fr;
          }

          .summit-login-brand {
            padding: 40px 30px;
          }

          .summit-login-form-section {
            padding: 40px 30px;
          }

          .brand-message h1 {
            font-size: 35px;
          }
        }

        /* MOBILE */

        @media (max-width: 650px) {
          .summit-login-page {
            min-height: 100vh;
            padding: 15px;
            align-items: flex-start;
            background: #f8fafc;
          }

          .summit-login-wrapper {
            display: block;
            min-height: auto;
            border-radius: 15px;
          }

          .summit-login-brand {
            display: none;
          }

          .summit-login-form-section {
            padding: 35px 22px;
          }

          .mobile-brand {
            display: flex;
            margin-bottom: 45px;
          }

          .mobile-brand .brand-logo-icon {
            background: #123d73;
            color: #ffffff;
          }

          .mobile-brand h2 {
            color: #123d73;
          }

          .mobile-brand span {
            color: #64748b;
          }

          .login-heading {
            margin-bottom: 30px;
          }

          .login-heading h1 {
            font-size: 29px;
          }

          .login-bottom {
            margin-top: 40px;
          }
        }

      `}</style>
    </div>
  );
}
