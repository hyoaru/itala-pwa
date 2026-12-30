import { Link } from "@tanstack/react-router";
import type { ThemeMode } from "@/infrastructure/hooks/theme-mode";
import { SETTINGS_COPY } from "../auth-copy";
import type { SettingsProfile } from "./settings-view-model";

const BackIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    aria-hidden="true"
  >
    <path d="m14.5 5-7 7 7 7" />
  </svg>
);

export interface SettingsScreenProps {
  profile: SettingsProfile;
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
  onSignOut: () => void;
  signingOut?: boolean;
}

export const SettingsScreen = ({
  profile,
  mode,
  onModeChange,
  onSignOut,
  signingOut = false,
}: SettingsScreenProps) => (
  <main className="settings-screen" aria-labelledby="settings-title">
    <div className="settings-scroll">
      <div className="settings-pad">
        <p className="greeting">{SETTINGS_COPY.eyebrow}</p>
        <div className="screen-head form-heading">
          <h1 id="settings-title" className="page-title">
            {SETTINGS_COPY.title}
          </h1>
          <Link
            to="/dashboard"
            className="icon-button"
            aria-label={SETTINGS_COPY.backLabel}
          >
            <BackIcon />
          </Link>
        </div>
        <section
          className="settings-profile"
          aria-label={SETTINGS_COPY.profileLabel}
        >
          <span className="settings-avatar" aria-hidden="true">
            {profile.initial}
          </span>
          <div>
            <p className="settings-name">{profile.name}</p>
            <p className="settings-email">{profile.email}</p>
          </div>
        </section>
        <section
          className="settings-panel"
          aria-label={SETTINGS_COPY.personalModeLabel}
        >
          <p className="settings-row__title">{SETTINGS_COPY.modeTitle}</p>
          <p className="settings-row__copy">{SETTINGS_COPY.modeCopy}</p>
          <div
            className="type-switch settings-mode"
            role="group"
            aria-label={SETTINGS_COPY.modeGroupLabel}
          >
            <button
              type="button"
              className={mode === "default" ? "selected" : undefined}
              aria-pressed={mode === "default"}
              onClick={() => onModeChange("default")}
            >
              {SETTINGS_COPY.modes.default}
            </button>
            <button
              type="button"
              className={mode === "jiya" ? "selected" : undefined}
              aria-pressed={mode === "jiya"}
              onClick={() => onModeChange("jiya")}
            >
              {SETTINGS_COPY.modes.jiya}
            </button>
          </div>
        </section>
        <button
          className="it-btn it-btn--quiet signout-button"
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          aria-busy={signingOut || undefined}
        >
          {signingOut ? SETTINGS_COPY.signingOut : SETTINGS_COPY.signOut}
        </button>
      </div>
    </div>
  </main>
);
