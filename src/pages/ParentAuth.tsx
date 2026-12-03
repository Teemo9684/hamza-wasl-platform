import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LogIn, UserRoundPlus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAppVersion } from "@/hooks/useAppVersion";
import { lightHaptic } from "@/utils/haptics";
import { ParentLoginForm } from "@/components/auth/ParentLoginForm";
import { ParentRegisterForm } from "@/components/auth/ParentRegisterForm";
import headerOrnamentAsset from "@/assets/header-ornament.jpg.asset.json";

type AuthTab = "login" | "register";

interface ParentAuthProps {
  initialTab?: AuthTab;
}

const ParentAuth = ({ initialTab = "login" }: ParentAuthProps) => {
  const navigate = useNavigate();
  const reducedMotion = useReducedMotion();
  const { version } = useAppVersion();
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const [prefilledEmail, setPrefilledEmail] = useState<string | undefined>(undefined);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let cancelled = false;

    const checkActiveSession = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const { data: profileData } = await supabase
        .from("profiles")
        .select("is_approved")
        .eq("id", user.id)
        .maybeSingle();

      if (!profileData?.is_approved || cancelled) return;

      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (cancelled || !roleData) return;

      if (roleData.role === "parent") {
        navigate("/dashboard/parent", { replace: true });
      } else if (roleData.role === "teacher") {
        navigate("/dashboard/teacher", { replace: true });
      } else if (roleData.role === "admin") {
        navigate("/dashboard/admin", { replace: true });
      }
    };

    checkActiveSession();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const handleTabChange = (tab: AuthTab) => {
    if (tab === activeTab) return;
    lightHaptic();
    setActiveTab(tab);
  };

  const handleRegistered = (email: string) => {
    setPrefilledEmail(email);
    setActiveTab("login");
  };

  return (
    <div
      className="parent-premium premium-auth min-h-dvh w-full flex flex-col md:items-center md:justify-center md:p-6 bg-background overflow-x-clip"
      style={{ "--premium-button-ornament": `url(${headerOrnamentAsset.url})` } as CSSProperties}
    >
      <div className="premium-auth-shell w-full flex-1 flex flex-col md:flex-none md:max-w-[440px] md:rounded-[2rem] md:overflow-hidden md:border md:border-border/60 bg-card">
        {/* Branded Native App Header */}
        <header className="auth-hero-surface premium-auth-header relative px-6 pt-6 pb-10 md:pt-8 md:pb-11 text-center overflow-hidden">
          <div
            className="premium-header-ornament pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{ "--premium-header-ornament": `url(${headerOrnamentAsset.url})` } as CSSProperties}
          />

          <div className="relative z-10 flex flex-col items-center gap-2">
            <div className="premium-auth-logo relative h-24 w-full max-w-[16rem] flex items-center justify-center">
              {/* همزة وصل */}
              <div className="absolute inset-0 flex flex-col items-center justify-center magic-rotate-1">
                <h1 className="premium-logo-text font-bold font-ruqaa text-auth-hero-foreground drop-shadow-sm">
                  <div>همزة</div>
                  <div>وصل</div>
                </h1>
              </div>

              {/* العربي التبسي */}
              <div className="absolute inset-0 flex flex-col items-center justify-center magic-rotate-2" aria-hidden="true">
                <div className="premium-logo-text font-bold font-ruqaa text-auth-hero-foreground drop-shadow-sm">
                  <div>العربي</div>
                  <div>التبسي</div>
                </div>
              </div>
            </div>
            <div className="premium-brand-rule" aria-hidden="true" />
            <p className="premium-auth-tagline px-2 font-tajawal text-auth-hero-muted">
              بوابة الأولياء لمتابعة المسار المدرسي للأبناء
            </p>
          </div>
        </header>

        {/* Overlapping Elevated Form Sheet */}
        <main className="auth-sheet premium-auth-sheet relative z-20 -mt-5 flex-1 rounded-t-[1.75rem] px-5 pt-5 pb-6 sm:px-7 flex flex-col justify-between">
          <div className="premium-auth-content">
            {/* Segmented Pill Tabs */}
            <div
              role="tablist"
              aria-label="خيارات الدخول والتسجيل"
              className="premium-tabs grid grid-cols-2 p-1 rounded-2xl bg-tab-track border border-border/50"
            >
              {(
                [
                  { id: "login" as const, label: "تسجيل الدخول", icon: LogIn },
                  { id: "register" as const, label: "حساب جديد", icon: UserRoundPlus },
                ]
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <Button
                    variant="parent-tab"
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleTabChange(tab.id)}
                    className={`relative h-11 rounded-xl font-cairo text-sm font-bold transition-colors z-10 ${
                      isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="parentAuthTabPill"
                        transition={reducedMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                        className="premium-tab-active absolute inset-0 rounded-xl bg-tab-active -z-10"
                      />
                    )}
                    <tab.icon className="h-4 w-4" strokeWidth={1.8} />
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            <div className="premium-form-intro">
              <h2 className="text-xl font-bold text-foreground">{activeTab === "login" ? "أهلاً بعودتك" : "أهلاً بك في همزة وصل"}</h2>
              <p className="text-sm font-tajawal text-muted-foreground">{activeTab === "login" ? "قريب من أبنائك، في كل خطوة." : "خطوة جديدة لمتابعة مسار أبنائك."}</p>
            </div>

            {/* Animated Form Content */}
            <AnimatePresence mode="wait" initial={false}>
              {activeTab === "login" ? (
                <motion.div
                  key="login-tab"
                  role="tabpanel"
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reducedMotion ? 0 : -10 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                >
                  <ParentLoginForm prefilledEmail={prefilledEmail} />
                </motion.div>
              ) : (
                <motion.div
                  key="register-tab"
                  role="tabpanel"
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reducedMotion ? 0 : -10 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                >
                  <ParentRegisterForm onRegistered={handleRegistered} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <footer className="premium-auth-footer pt-6 text-center space-y-3">
            <div className="flex items-center justify-center gap-1.5 text-xs font-tajawal text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" strokeWidth={1.7} />
              <span>همزة وصل · بوابة الأولياء</span>
            </div>
            <p className="text-[11px] font-cairo text-muted-foreground/80">
              المدرسة الابتدائية العربي التبسي {version ? `· الإصدار ${version}` : ""}
            </p>
          </footer>
        </main>
      </div>
    </div>
  );
};

export default ParentAuth;