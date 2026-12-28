import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, FilePlus2, Loader2, Search, ShieldCheck } from "lucide-react";
import { api } from "./api/client";
import { AdminDashboard } from "./components/AdminDashboard";
import { AdminLogin } from "./components/AdminLogin";
import { ComplaintForm } from "./components/ComplaintForm";
import { PortalHeader } from "./components/PortalHeader";
import { TicketReceipt } from "./components/TicketReceipt";
import { Toast, type ToastMessage } from "./components/Toast";
import { TrackStatus } from "./components/TrackStatus";
import { TRANSLATIONS, type Language } from "./i18n/translations";
import type {
  AdminLoginResponse,
  AdminUserInfo,
  ComplaintPublicCreatedResponse,
  MetaResponse,
} from "./types/portal";

type CitizenTab = "submit" | "track";

const ADMIN_TOKEN_KEY = "ars_admin_token";
const LANG_KEY = "ars_portal_lang";

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "en" ? "en" : "mr";
  });
  const t = TRANSLATIONS[lang];

  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [isAdminView, setIsAdminView] = useState(false);
  const [activeTab, setActiveTab] = useState<CitizenTab>("submit");
  const [receipt, setReceipt] = useState<ComplaintPublicCreatedResponse | null>(null);
  const [trackTicketId, setTrackTicketId] = useState("");

  const [adminToken, setAdminToken] = useState<string | null>(() =>
    localStorage.getItem(ADMIN_TOKEN_KEY)
  );
  const [adminUser, setAdminUser] = useState<AdminUserInfo | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const handleChangeLang = (next: Language) => {
    setLang(next);
    localStorage.setItem(LANG_KEY, next);
  };

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((current) => (current?.text === text ? null : current));
    }, 3500);
  }, []);

  const loadMeta = useCallback(async () => {
    setMetaError(null);
    try {
      const data = await api.getMeta();
      setMeta(data);
    } catch {
      setMetaError(t.backendOfflineDesc);
    }
  }, [t.backendOfflineDesc]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    if (!adminToken) {
      setAdminUser(null);
      return;
    }
    api
      .adminMe(adminToken)
      .then((user) => setAdminUser(user))
      .catch(() => {
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        setAdminToken(null);
        setAdminUser(null);
      });
  }, [adminToken]);

  const handleLoginSuccess = (data: AdminLoginResponse) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);
    setAdminToken(data.access_token);
    setAdminUser(data.admin);
    showToast("success", `Welcome, ${data.admin.full_name}`);
  };

  const handleLogout = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken(null);
    setAdminUser(null);
  }, []);

  const handleTrackTicket = (ticketId: string) => {
    setTrackTicketId(ticketId);
    setReceipt(null);
    setActiveTab("track");
    setIsAdminView(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFBF5]">
      <PortalHeader
        lang={lang}
        onChangeLang={handleChangeLang}
        isAdminView={isAdminView}
        onToggleAdminView={() => setIsAdminView((prev) => !prev)}
        onGoHome={() => {
          setIsAdminView(false);
          setActiveTab("submit");
          setReceipt(null);
        }}
      />

      <main
        className={`mx-auto w-full flex-1 px-4 py-5 sm:px-6 sm:py-7 ${
          isAdminView && adminUser ? "max-w-5xl" : "max-w-xl"
        }`}
      >
        {metaError ? (
          <div className="card-shadow rounded-2xl border border-red-200 bg-white p-6 text-center">
            <AlertTriangle className="mx-auto mb-3 h-10 w-10 text-red-500" />
            <h2 className="text-lg font-bold text-[#1E293B]">
              {t.backendOfflineTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{metaError}</p>
            <button
              type="button"
              onClick={() => void loadMeta()}
              className="saffron-gradient mt-4 rounded-xl px-5 py-2.5 text-sm font-bold text-white"
            >
              {t.retryBtn}
            </button>
          </div>
        ) : !meta ? (
          <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6F00]" />
            <p className="text-sm font-medium">{t.loadingPortal}</p>
          </div>
        ) : isAdminView ? (
          adminToken && adminUser ? (
            <AdminDashboard
              token={adminToken}
              admin={adminUser}
              wards={meta.wards}
              categories={meta.categories}
              onLogout={handleLogout}
              onNotify={showToast}
            />
          ) : (
            <AdminLogin onLoginSuccess={handleLoginSuccess} />
          )
        ) : (
          <div className="space-y-4">
            {/* Segmented Tab Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-orange-100 bg-white p-1.5 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("submit");
                  setReceipt(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                  activeTab === "submit"
                    ? "saffron-gradient text-white shadow-sm"
                    : "text-slate-600 hover:bg-orange-50"
                }`}
              >
                <FilePlus2 className="h-4 w-4" />
                <span>{t.tabSubmit}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("track")}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
                  activeTab === "track"
                    ? "saffron-gradient text-white shadow-sm"
                    : "text-slate-600 hover:bg-orange-50"
                }`}
              >
                <Search className="h-4 w-4" />
                <span>{t.tabTrack}</span>
              </button>
            </div>

            {activeTab === "submit" ? (
              receipt ? (
                <TicketReceipt
                  lang={lang}
                  receipt={receipt}
                  onTrackTicket={handleTrackTicket}
                  onNewComplaint={() => setReceipt(null)}
                />
              ) : (
                <ComplaintForm
                  lang={lang}
                  wards={meta.wards}
                  categories={meta.categories}
                  maxUploadSizeMb={meta.max_upload_size_mb}
                  onSuccess={(data) => {
                    setReceipt(data);
                    showToast(
                      "success",
                      t.toastSubmitted.replace("{id}", data.ticket_id)
                    );
                  }}
                  onError={(msg) => showToast("error", msg)}
                />
              )
            ) : (
              <TrackStatus lang={lang} initialTicketId={trackTicketId} />
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t border-green-100 bg-[#ECFDF3]/80 px-4 py-3 text-center">
        <p className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#138808]">
          <ShieldCheck className="h-4 w-4" />
          <span>{t.footerVerified}</span>
        </p>
      </footer>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
