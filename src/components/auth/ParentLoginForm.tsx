import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Mail, Lock, Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { showError, showSuccess, showWarning, ErrorMessages } from "@/utils/errorMessages";
import { lightHaptic } from "@/utils/haptics";

interface ParentLoginFormProps {
  prefilledEmail?: string;
}

export const ParentLoginForm = ({ prefilledEmail }: ParentLoginFormProps) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    if (prefilledEmail) {
      setEmail(prefilledEmail);
      return;
    }
    const savedEmail = localStorage.getItem("parent_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
    localStorage.removeItem("parent_password");
  }, [prefilledEmail]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    lightHaptic();

    if (!email.trim() || !password.trim()) {
      showWarning("حقول مطلوبة", "الرجاء إدخال البريد الإلكتروني وكلمة المرور");
      return;
    }

    setIsLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      if (error) throw error;

      if (data.user) {
        // Finish a verified-email pending first-child link before admin review.
        // The database permits this only while the account is unapproved.
        const schoolId = data.user.user_metadata?.national_school_id;
        if (typeof schoolId === "string" && /^[0-9]{16}$/.test(schoolId)) {
          const { data: pendingProfile } = await supabase.from("profiles")
            .select("is_approved").eq("id", data.user.id).maybeSingle();
          if (pendingProfile && !pendingProfile.is_approved) {
            const { error: pendingLinkError } = await supabase.rpc("link_parent_to_student", {
              _parent_id: data.user.id,
              _national_school_id: schoolId,
            });
            if (pendingLinkError) {
              showWarning("الربط قيد المراجعة", "اطلب من الإدارة مراجعة الرقم المدرسي قبل اعتماد الحساب.");
            }
          }
        }
        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("is_approved")
          .eq("id", data.user.id)
          .single();

        if (profileError) throw profileError;

        if (!profileData.is_approved) {
          showWarning(
            "الحساب قيد المراجعة",
            "حسابك قيد المراجعة من قبل الإدارة. انتظر حتى يتم اعتماد حسابك."
          );
          await supabase.auth.signOut();
          return;
        }

        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.user.id)
          .eq("role", "parent")
          .maybeSingle();

        if (roleError) throw roleError;

        if (!roleData) {
          ErrorMessages.NOT_PARENT_ACCOUNT();
          await supabase.auth.signOut();
          return;
        }

        if (rememberMe) {
          localStorage.setItem("parent_email", email.trim());
        } else {
          localStorage.removeItem("parent_email");
        }

        showSuccess("تم تسجيل الدخول بنجاح", "مرحباً بك في همزة وصل");
        setTimeout(() => navigate("/dashboard/parent", { replace: true }), 100);
      }
    } catch (error: unknown) {
      showError(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      showWarning("حقل مطلوب", "الرجاء إدخال البريد الإلكتروني");
      return;
    }

    setIsResetting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;

      showSuccess("تم الإرسال", "أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني");
      setIsResetDialogOpen(false);
      setResetEmail("");
    } catch (error: unknown) {
      showError(error, "خطأ في الإرسال");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <form onSubmit={handleLogin} autoComplete="on" className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="parent-login-email" className="text-sm font-semibold text-foreground font-cairo">
          البريد الإلكتروني
        </Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            id="parent-login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="parent@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input pr-11 text-left"
            dir="ltr"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="parent-login-password" className="text-sm font-semibold text-foreground font-cairo">
          كلمة المرور
        </Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            id="parent-login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input pr-11 pl-11"
            required
          />
          <Button
            variant="ghost"
            size="icon"
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
            className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-xl text-muted-foreground hover:text-primary transition-colors p-1"
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <div className="flex items-center gap-2">
          <Checkbox
            id="remember-parent"
            checked={rememberMe}
            onCheckedChange={(checked) => setRememberMe(checked === true)}
          />
          <Label htmlFor="remember-parent" className="text-sm font-cairo text-muted-foreground cursor-pointer select-none">
            تذكرني
          </Label>
        </div>

        <Dialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
          <DialogTrigger asChild>
            <Button
              variant="link"
              type="button"
              className="h-auto p-0 text-xs sm:text-sm font-semibold text-primary transition-colors font-cairo"
            >
              نسيت كلمة المرور؟
            </Button>
          </DialogTrigger>
          <DialogContent className="rounded-3xl max-w-sm">
            <DialogHeader className="text-right">
              <DialogTitle className="font-cairo text-lg">استرجاع كلمة المرور</DialogTitle>
              <DialogDescription className="font-cairo text-sm">
                أدخل بريدك الإلكتروني وسنرسل لك رابطاً آمناً لتعيين كلمة مرور جديدة
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleResetPassword} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="font-cairo text-sm">البريد الإلكتروني</Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="parent@example.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  className="auth-input text-left"
                  dir="ltr"
                  required
                />
              </div>
              <Button type="submit" disabled={isResetting} className="w-full h-12 rounded-2xl bg-gradient-primary text-primary-foreground font-cairo font-bold">
                {isResetting ? <Loader2 className="h-5 w-5 animate-spin" /> : "إرسال رابط الاسترجاع"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Button
        variant="premium"
        type="submit"
        disabled={isLoading}
        className="w-full h-[52px] rounded-2xl font-cairo text-base mt-2"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            جاري الدخول...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            دخول إلى حسابي
            <ArrowLeft className="h-5 w-5" />
          </span>
        )}
      </Button>
    </form>
  );
};