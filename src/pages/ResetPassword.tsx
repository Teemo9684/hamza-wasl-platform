import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { showError, showSuccess, showWarning } from "@/utils/errorMessages";
import { checkPasswordStrength } from "@/components/auth/parentAuthValidation";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isRecovery, setIsRecovery] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) {
      setIsRecovery(true);
    }
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const strength = checkPasswordStrength(password);
  const matches = password === confirmPassword && confirmPassword.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (strength.strength === "weak") {
      showWarning("كلمة مرور ضعيفة", "يجب أن تحتوي على 8 أحرف مع حرف كبير وصغير ورقم");
      return;
    }
    if (!matches) {
      showWarning("عدم تطابق", "كلمتا المرور غير متطابقتين");
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      showSuccess("تم تحديث كلمة المرور", "يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة");
      navigate("/", { replace: true });
    } catch (error: unknown) {
      showError(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md rounded-[2rem] overflow-hidden shadow-2xl border border-border/60 bg-card">
        <div className="auth-hero-surface px-6 py-8 text-center">
          <h1 className="text-2xl font-extrabold font-cairo text-auth-hero-foreground">
            تعيين كلمة مرور جديدة
          </h1>
          <p className="text-sm font-tajawal text-auth-hero-muted mt-1">
            {isRecovery ? "أدخل كلمة مرور قوية لحسابك" : "افتح رابط الاسترجاع المرسل إلى بريدك الإلكتروني"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-pwd" className="text-sm font-semibold font-cairo">كلمة المرور الجديدة</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                id="new-pwd"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-input pr-11 pl-11"
                placeholder="8 أحرف مع حرف كبير وصغير ورقم"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground p-1"
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-new-pwd" className="text-sm font-semibold font-cairo">تأكيد كلمة المرور</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                id="confirm-new-pwd"
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="auth-input pr-11 pl-11"
                placeholder="أعد كتابة كلمة المرور"
                required
              />
              {matches && <CheckCircle2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-success" />}
            </div>
          </div>

          <Button
            type="submit"
            disabled={isLoading || !matches || strength.strength === "weak"}
            className="w-full h-12 rounded-2xl bg-gradient-primary text-primary-foreground font-cairo font-bold"
          >
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "حفظ كلمة المرور الجديدة"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;