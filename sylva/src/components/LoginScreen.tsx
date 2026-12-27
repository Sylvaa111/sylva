import React from 'react';
import { Cloud, FolderSync, Smartphone } from 'lucide-react';
import { LeafMark } from './WoodlandArt';

interface LoginScreenProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  notice: string | null;
}

export function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button"
    >
      <div className="gsi-material-button-state" />
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span className="gsi-material-button-contents">{label}</span>
        <span style={{ display: 'none' }}>{label}</span>
      </div>
    </button>
  );
}

export function LoginScreen({ onSignIn, isSigningIn, notice }: LoginScreenProps) {
  return (
    <div className="min-h-screen woodland-desk flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] rounded-3xl binder-shadow border border-[#3e3322]/25 overflow-hidden grid grid-cols-1 md:grid-cols-12 bg-[var(--paper-card)]">
        {/* Left wood-bound cover panel */}
        <div className="md:col-span-5 bg-[var(--spine-bg)] text-[var(--spine-text)] p-8 flex flex-col justify-between gap-8 relative">
          <div className="wood-sign relative rounded-2xl px-5 py-5 text-center">
            <span className="absolute -top-3 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-[#5f824b] border-2 border-[#425c32] flex items-center justify-center text-[#f4e8ca] shadow-sm">
              <LeafMark className="w-4 h-4" />
            </span>
            <span className="block text-[11px] uppercase tracking-[0.18em] text-[#f0dec2] font-medium mt-1">
              Personal Study Studio
            </span>
            <span className="block font-display text-[30px] leading-tight font-semibold text-[#fff9ec] mt-1">
              Sylva
            </span>
            <span className="block text-[13px] text-[#e7d4b3]">
              Planner &amp; Spiral Notebooks
            </span>
          </div>

          <div className="flex flex-col gap-3.5 text-[13px] text-[#e9e4d5]">
            <div className="flex items-start gap-3">
              <Cloud className="w-4 h-4 mt-0.5 text-[#f0d79c] shrink-0" />
              <p className="leading-snug">
                Back up all notebooks, mock tests, logs &amp; syllabus directly to your own Google Drive.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Smartphone className="w-4 h-4 mt-0.5 text-[#f0d79c] shrink-0" />
              <p className="leading-snug">
                Share photos from your iPhone to Google Drive and insert them straight onto any page.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <FolderSync className="w-4 h-4 mt-0.5 text-[#f0d79c] shrink-0" />
              <p className="leading-snug">
                Your data stays in your account—restore on any laptop, tablet, or phone anytime.
              </p>
            </div>
          </div>

          <p className="text-[11.5px] text-[var(--spine-muted)] leading-relaxed">
            Accesses only your profile and Google Drive files when you choose to sync or import.
          </p>
        </div>

        {/* Right parchment sign-in panel */}
        <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center gap-6 parchment-canvas">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)] mb-2">
              Sign in to continue
            </p>
            <h1 className="font-display text-3xl sm:text-[34px] leading-tight font-semibold text-[var(--ink)]">
              Your personal desk awaits
            </h1>
            <p className="text-[14.5px] text-[var(--ink-secondary)] mt-2.5 leading-relaxed">
              Sign in with Google to open your individual profile, connect your Google Drive backups, and bring in question screenshots or PDFs from any device.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3">
            <GoogleSignInButton
              onClick={onSignIn}
              disabled={isSigningIn}
              label={isSigningIn ? 'Signing in...' : 'Sign in with Google'}
            />
            {notice && (
              <p className="text-[13px] text-[#9b3f30] bg-[#fae8e4] border border-[#e3bdb5] rounded-xl px-3.5 py-2.5 w-full">
                {notice}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--paper-border)] text-[12.5px] text-[var(--ink-muted)] leading-relaxed">
            This opens your own planner profile inside the app. You can save backups to a dedicated <strong className="text-[var(--ink-secondary)]">Sylva</strong> folder in your Google Drive and restore them anytime.
          </div>
        </div>
      </div>
    </div>
  );
}
