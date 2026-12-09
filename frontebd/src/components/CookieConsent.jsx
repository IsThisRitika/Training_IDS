import { useEffect, useState } from "react";
import { Shield } from "lucide-react";

const COOKIE_NAME = "hogwartsCookieConsent";

const defaultPreferences = {
  necessary: true,
  analytics: false,
  preferences: false,
};

function getSavedConsent() {
  const cookies = document.cookie.split("; ");
  const consentCookie = cookies.find((cookie) =>
    cookie.startsWith(`${COOKIE_NAME}=`)
  );

  if (!consentCookie) return null;

  try {
    return JSON.parse(
      decodeURIComponent(consentCookie.substring(COOKIE_NAME.length + 1))
    );
  } catch {
    return null;
  }
}

function saveConsent(preferences) {
  const consentData = {
    ...preferences,
    savedAt: new Date().toISOString(),
  };

  const value = encodeURIComponent(JSON.stringify(consentData));
  document.cookie = `${COOKIE_NAME}=${value}; max-age=${
    60 * 60 * 24 * 180
  }; path=/; SameSite=Lax`;

  return consentData;
}

function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences, setPreferences] = useState(defaultPreferences);

  useEffect(() => {
    const saved = getSavedConsent();

    if (saved) {
      setPreferences({
        necessary: true,
        analytics: Boolean(saved.analytics),
        preferences: Boolean(saved.preferences),
      });
    } else {
      setVisible(true);
    }
  }, []);

  const acceptAll = () => {
    const choices = { necessary: true, analytics: true, preferences: true };
    saveConsent(choices);
    setPreferences(choices);
    setVisible(false);
    setSettingsOpen(false);
  };

  const rejectOptional = () => {
    const choices = { necessary: true, analytics: false, preferences: false };
    saveConsent(choices);
    setPreferences(choices);
    setVisible(false);
    setSettingsOpen(false);
  };

  const saveCustomPreferences = () => {
    const choices = { ...preferences, necessary: true };
    saveConsent(choices);
    setPreferences(choices);
    setVisible(false);
    setSettingsOpen(false);
  };

  const togglePreference = (name) => {
    setPreferences((previous) => ({
      ...previous,
      [name]: !previous[name],
    }));
  };

  const openSettings = () => {
    const saved = getSavedConsent();
    if (saved) {
      setPreferences({
        necessary: true,
        analytics: Boolean(saved.analytics),
        preferences: Boolean(saved.preferences),
      });
    }
    setSettingsOpen(true);
    setVisible(true);
  };

  return (
    <>
      {!visible && (
        <button
          type="button"
          onClick={openSettings}
          className="fixed bottom-4 left-4 z-40 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
        >
          Privacy Settings
        </button>
      )}

      {visible && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-lg border border-slate-800 bg-slate-900 p-5 text-slate-100">
            <div className="mb-3 flex items-center gap-2.5">
              <Shield size={18} className="text-sky-400" />
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Session & Cookie Preferences
                </h2>
                <p className="text-xs text-slate-400">
                  SentinelIDS Security Console
                </p>
              </div>
            </div>

            <p className="mb-4 text-xs leading-5 text-slate-300">
              Necessary HttpOnly cookies are required for authenticated session integrity.
              Choose whether optional telemetry preferences are enabled.
            </p>

            <div className="mb-2.5 flex items-center justify-between rounded border border-slate-800 bg-slate-950 p-3">
              <div>
                <h3 className="text-xs font-medium text-slate-200">
                  Strictly Necessary
                </h3>
                <p className="text-[11px] text-slate-400">
                  Required for JWT session and CSRF protection.
                </p>
              </div>
              <input
                type="checkbox"
                checked={true}
                disabled
                className="h-4 w-4 accent-sky-500"
                aria-label="Necessary cookies always enabled"
              />
            </div>

            <div className="mb-2.5 flex items-center justify-between rounded border border-slate-800 bg-slate-950 p-3">
              <div>
                <h3 className="text-xs font-medium text-slate-200">
                  Diagnostic Telemetry
                </h3>
                <p className="text-[11px] text-slate-400">
                  Console performance metrics.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.analytics}
                onChange={() => togglePreference("analytics")}
                className="h-4 w-4 accent-sky-500"
                aria-label="Diagnostic telemetry cookies"
              />
            </div>

            <div className="mb-4 flex items-center justify-between rounded border border-slate-800 bg-slate-950 p-3">
              <div>
                <h3 className="text-xs font-medium text-slate-200">
                  UI Preferences
                </h3>
                <p className="text-[11px] text-slate-400">
                  Remember filter and layout settings.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.preferences}
                onChange={() => togglePreference("preferences")}
                className="h-4 w-4 accent-sky-500"
                aria-label="Preference cookies"
              />
            </div>

            <div className="flex flex-col gap-2">
              {!settingsOpen ? (
                <>
                  <button
                    type="button"
                    onClick={acceptAll}
                    className="w-full rounded bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500"
                  >
                    Accept All
                  </button>
                  <button
                    type="button"
                    onClick={rejectOptional}
                    className="w-full rounded border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    Necessary Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="text-xs text-sky-400 hover:underline"
                  >
                    Customize Preferences
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={saveCustomPreferences}
                    className="w-full rounded bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500"
                  >
                    Save Preferences
                  </button>
                  <button
                    type="button"
                    onClick={rejectOptional}
                    className="w-full rounded border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    Necessary Only
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default CookieConsent;
