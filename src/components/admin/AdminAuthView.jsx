import { Link } from 'react-router-dom';
import { IMAGES } from '../../data/shipmateData';
import { ArrowIcon, ExternalIcon } from '../Icons';

export default function AdminAuthView({
  authView,
  loginUser,
  setLoginUser,
  loginPass,
  setLoginPass,
  showLoginPass,
  setShowLoginPass,
  rememberMe,
  setRememberMe,
  loginSuccess,
  loginErr,
  loggingIn,
  handleLogin,
  openForgotPassword,
  backToLogin,
  forgotStep,
  setForgotStep,
  forgotId,
  setForgotId,
  forgotCode,
  setForgotCode,
  forgotNewPass,
  setForgotNewPass,
  forgotConfirmPass,
  setForgotConfirmPass,
  showForgotPass,
  setShowForgotPass,
  forgotLoading,
  forgotErr,
  setForgotErr,
  forgotInfo,
  handleRequestResetCode,
  handleVerifyResetCode,
  handleResetPasswordSubmit,
}) {
  return (
    <div className="adm-login-screen">
      <div className="adm-login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
          <div className="adm-brand-mark" style={{ border: '1px solid var(--border-subtle)', width: 46, height: 46 }}>
            <img src={IMAGES.logo} alt="ShipMate" />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem' }}>
              {authView === 'forgot' ? 'Reset Password' : 'ShipMate Admin'}
            </h2>
            <span className="mono text-muted" style={{ fontSize: '0.72rem' }}>
              {authView === 'forgot' ? 'GMAIL 6-DIGIT VERIFICATION' : 'Please sign in to access the Admin Portal'}
            </span>
          </div>
        </div>

        {authView === 'login' ? (
          <>
            <form onSubmit={handleLogin} autoComplete="off">
              <div className="form-group">
                <label className="form-label" htmlFor="adm-u">Username or Email</label>
                <input
                  id="adm-u"
                  className="form-control"
                  type="text"
                  autoComplete="off"
                  placeholder="Enter username or email"
                  required
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                />
              </div>
              <div className="form-group">
                <div className="adm-label-row">
                  <label className="form-label" htmlFor="adm-p" style={{ marginBottom: 0 }}>Password</label>
                  <button type="button" className="adm-link-btn" onClick={openForgotPassword}>
                    Forgot password?
                  </button>
                </div>
                <div className="adm-pass-wrap">
                  <input
                    id="adm-p"
                    className="form-control"
                    type={showLoginPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Enter password"
                    required
                    value={loginPass}
                    onChange={(e) => setLoginPass(e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-pass-toggle"
                    onClick={() => setShowLoginPass((v) => !v)}
                    aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                    aria-pressed={showLoginPass}
                    title={showLoginPass ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPass ? (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
              <div className="adm-login-options">
                <label className="adm-remember-label" htmlFor="adm-remember">
                  <input
                    id="adm-remember"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>
                <span className="adm-remember-hint">
                  {rememberMe ? 'Keep signed in (30 days)' : 'This session only'}
                </span>
              </div>
              {loginSuccess && <div className="admin-toast" role="status">{loginSuccess}</div>}
              {loginErr && <div className="admin-toast error" role="alert">{loginErr}</div>}
              <button className="btn btn-primary btn-lg" type="submit" disabled={loggingIn} style={{ width: '100%' }}>
                {loggingIn ? 'Signing In...' : <>Sign In to Admin Portal <ArrowIcon /></>}
              </button>
            </form>

            <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
              <Link to="/" className="text-green" style={{ fontWeight: 600 }}>&larr; Public Website</Link>
            </div>
          </>
        ) : (
          <>
            <div className="adm-fp-steps" aria-label="Password reset progress">
              <span className={forgotStep >= 1 ? 'active' : ''}>1. Email</span>
              <span className={forgotStep >= 2 ? 'active' : ''}>2. Verify Code</span>
              <span className={forgotStep >= 3 ? 'active' : ''}>3. New Password</span>
            </div>

            {forgotStep === 1 && (
              <form onSubmit={handleRequestResetCode} autoComplete="off">
                <p className="text-muted" style={{ fontSize: '0.86rem', marginBottom: 16 }}>
                  Enter your registered <strong>email address</strong>. We&rsquo;ll send a 6-digit verification code directly to that email to change your password.
                </p>
                <div className="form-group">
                  <label className="form-label" htmlFor="fp-id">Email Address *</label>
                  <input
                    id="fp-id"
                    className="form-control"
                    type="email"
                    required
                    placeholder="you@gmail.com"
                    value={forgotId}
                    onChange={(e) => setForgotId(e.target.value)}
                    autoFocus
                  />
                </div>
                {forgotErr && <div className="admin-toast error" role="alert">{forgotErr}</div>}
                <button className="btn btn-primary btn-lg" type="submit" disabled={forgotLoading} style={{ width: '100%' }}>
                  {forgotLoading ? 'Sending Code...' : <>Send Verification Code <ArrowIcon /></>}
                </button>
              </form>
            )}

            {forgotStep === 2 && (
              <form onSubmit={handleVerifyResetCode} autoComplete="off">
                <div className="adm-fp-notice">
                  <div>
                    6-digit verification code sent to <strong>{forgotInfo?.target_email || forgotInfo?.masked_email}</strong>
                  </div>
                  <div className="adm-fp-notice-sub">
                    Check your real Gmail inbox (and Spam/Promotions folder) for the email titled <strong>ShipMate Admin Verification Code</strong>. Code expires in {forgotInfo?.expires_in_minutes || 10} minutes.
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <a
                      className="btn btn-outline btn-sm"
                      href={forgotInfo?.gmail_inbox_url || 'https://mail.google.com/mail/u/0/#inbox'}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open Gmail Inbox <ExternalIcon />
                    </a>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="fp-code">6-Digit Verification Code</label>
                  <input
                    id="fp-code"
                    className="form-control adm-otp-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    autoFocus
                  />
                </div>
                {forgotErr && <div className="admin-toast error" role="alert">{forgotErr}</div>}
                <button className="btn btn-primary btn-lg" type="submit" disabled={forgotLoading || forgotCode.length !== 6} style={{ width: '100%' }}>
                  {forgotLoading ? 'Verifying...' : <>Verify Code <ArrowIcon /></>}
                </button>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontSize: '0.8rem' }}>
                  <button type="button" className="adm-link-btn" onClick={() => { setForgotStep(1); setForgotErr(''); }}>
                    Change email
                  </button>
                  <button type="button" className="adm-link-btn" disabled={forgotLoading} onClick={() => handleRequestResetCode()}>
                    Resend code
                  </button>
                </div>
              </form>
            )}

            {forgotStep === 3 && (
              <form onSubmit={handleResetPasswordSubmit} autoComplete="off">
                <div className="admin-toast" style={{ marginBottom: 14, fontSize: '0.84rem' }}>
                  Verified via Gmail ({forgotInfo?.masked_email}). Enter your new password below.
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="fp-new-pass">New Password (min 6 chars)</label>
                  <div className="adm-pass-wrap">
                    <input
                      id="fp-new-pass"
                      className="form-control"
                      type={showForgotPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      minLength={6}
                      placeholder="Enter new password"
                      value={forgotNewPass}
                      onChange={(e) => setForgotNewPass(e.target.value)}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="adm-pass-toggle"
                      onClick={() => setShowForgotPass((v) => !v)}
                      aria-label={showForgotPass ? 'Hide password' : 'Show password'}
                    >
                      {showForgotPass ? (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="fp-confirm-pass">Confirm New Password</label>
                  <input
                    id="fp-confirm-pass"
                    className="form-control"
                    type={showForgotPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    value={forgotConfirmPass}
                    onChange={(e) => setForgotConfirmPass(e.target.value)}
                  />
                </div>
                {forgotErr && <div className="admin-toast error" role="alert">{forgotErr}</div>}
                <button className="btn btn-primary btn-lg" type="submit" disabled={forgotLoading} style={{ width: '100%' }}>
                  {forgotLoading ? 'Updating Password...' : <>Change Password <ArrowIcon /></>}
                </button>
              </form>
            )}

            <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
              <button type="button" className="adm-link-btn" onClick={backToLogin}>
                &larr; Back to Sign In
              </button>
              <Link to="/" className="text-green" style={{ fontWeight: 600 }}>&larr; Public Website</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
