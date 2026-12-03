import { useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  User,
  Mail,
  Phone,
  Hash,
  Lock,
  Eye,
  EyeOff,
  Info,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { parentRegistrationSchema } from "@/lib/validations";
import { showError, showSuccess, showWarning } from "@/utils/errorMessages";
import { lightHaptic } from "@/utils/haptics";
import {
  checkPasswordStrength,
  getArabicRegistrationError,
  sanitizeSchoolId,
  validateParentStepOne,
} from "./parentAuthValidation";

interface ParentRegisterFormProps {
  onRegistered: (email: string) => void;
}

export const ParentRegisterForm = ({ onRegistered }: ParentRegisterFormProps) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    nationalSchoolId: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [studentValidation, setStudentValidation] = useState<{
    isChecking: boolean;
    isValid: boolean | null;
    studentName: string | null;
    error: string | null;
  }>({ isChecking: false, isValid: null, studentName: null, error: null });

  const passwordStrength = checkPasswordStrength(formData.password);
  const passwordsMatch =
    formData.password === formData.confirmPassword && formData.confirmPassword.length > 0;

  const validateStudentId = useCallback(async (schoolId: string) => {
    if (!schoolId || schoolId.length < 10) {
      setStudentValidation({
        isChecking: false,
        isValid: null,
        studentName: null,
        error: schoolId.length > 0 ? "الرقم المدرسي يجب أن يكون 16 رقماً" : null,
      });
      return;
    }

    setStudentValidation((prev) => ({ ...prev, isChecking: true, error: null }));

    try {
      const { data: studentData, error: studentError } = await supabase.rpc(
        "check_student_exists",
        { _national_school_id: schoolId.trim() }
      );

      if (studentError) {
        setStudentValidation({ isChecking: false, isValid: false, studentName: null, error: "حدث خطأ أثناء التحقق" });
        return;
      }

      if (!studentData || studentData.length === 0) {
        setStudentValidation({ isChecking: false, isValid: false, studentName: null, error: "لم يتم العثور على تلميذ بهذا الرقم" });
      } else {
        setStudentValidation({
          isChecking: false,
          isValid: true,
          studentName: studentData[0]?.student_name ?? null,
          error: null,
        });
      }
    } catch {
      setStudentValidation({ isChecking: false, isValid: false, studentName: null, error: "حدث خطأ أثناء التحقق" });
    }
  }, []);

  useEffect(() => {
    const timeoutId: ReturnType<typeof setTimeout> = setTimeout(() => {
      if (formData.nationalSchoolId) {
        validateStudentId(formData.nationalSchoolId);
      } else {
        setStudentValidation({ isChecking: false, isValid: null, studentName: null, error: null });
      }
    }, 450);
    return () => clearTimeout(timeoutId);
  }, [formData.nationalSchoolId, validateStudentId]);

  const handleNextStep = () => {
    lightHaptic();
    const errorMsg = validateParentStepOne(formData);
    if (errorMsg) {
      showWarning("تحقق من البيانات", errorMsg);
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    lightHaptic();

    if (formData.password !== formData.confirmPassword) {
      showWarning("كلمة المرور", "كلمتا المرور غير متطابقتين");
      return;
    }

    setIsLoading(true);
    try {
      parentRegistrationSchema.parse({
        full_name: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        national_school_id: formData.nationalSchoolId.trim(),
        password: formData.password,
      });

      const { data: studentCheck, error: checkError } = await supabase.rpc("check_student_exists", {
        _national_school_id: formData.nationalSchoolId.trim(),
      });

      if (checkError || !studentCheck || studentCheck.length === 0) {
        const info = getArabicRegistrationError("student not found");
        showError(info.title, info.description);
        return;
      }

      // Never disclose pupil identity from a pre-registration school number check.

      const { data, error } = await supabase.auth.signUp({
        email: formData.email.trim(),
        password: formData.password,
        options: {
          data: { full_name: formData.fullName.trim(), phone: formData.phone.trim(), national_school_id: formData.nationalSchoolId.trim() },
          emailRedirectTo: `${window.location.origin}/dashboard/parent`,
        },
      });

      if (error) throw error;

      if (data.user) {
        // A new account might require email confirmation before the service
        // issues a session. Never attempt a privileged link without a session.
        // The school must verify parentage before approving either way.
        if (data.session) {
          const { error: linkError } = await supabase.rpc("link_parent_to_student", {
            _parent_id: data.user.id,
            _national_school_id: formData.nationalSchoolId.trim(),
          });
          if (linkError) {
            showWarning("ربط التلميذ قيد المراجعة", "يرجى التواصل مع إدارة المدرسة للتحقق من الرقم المدرسي.");
          }
        }
        showSuccess(
          "تم استقبال التسجيل",
          "تحقق من بريدك الإلكتروني عند الحاجة. ستراجع إدارة المدرسة صلة القرابة قبل اعتماد الحساب وربط التلميذ."
        );
        onRegistered(formData.email.trim());
      }
    } catch (error: unknown) {
      const info = getArabicRegistrationError(error);
      showError(info.title, info.description);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} autoComplete="on" className="space-y-3.5">
      {/* Compact 2-step indicator */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-cairo">
          <span className="font-semibold text-primary">
            {step === 1 ? "الخطوة 1 من 2 · بيانات ولي الأمر" : "الخطوة 2 من 2 · ربط التلميذ وكلمة المرور"}
          </span>
          <span className="text-muted-foreground">{step === 1 ? "50%" : "100%"}</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="h-1.5 rounded-full bg-primary transition-colors" />
          <div className={`h-1.5 rounded-full transition-colors ${step === 2 ? "bg-primary" : "bg-muted"}`} />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === 1 ? (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -16 }}
            transition={{ duration: 0.2 }}
            className="space-y-3"
          >
            <div className="space-y-1.5">
              <Label htmlFor="reg-fullname" className="text-sm font-semibold font-cairo">الاسم الكامل</Label>
              <div className="relative">
                <User className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="reg-fullname"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="مثال: محمد أحمد بن علي"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="auth-input pr-11"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-phone" className="text-sm font-semibold font-cairo">رقم الهاتف</Label>
              <div className="relative">
                <Phone className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="reg-phone"
                  name="tel"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0555123456"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="auth-input pr-11 text-left"
                  dir="ltr"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email" className="text-sm font-semibold font-cairo">البريد الإلكتروني</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="reg-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="parent@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="auth-input pr-11 text-left"
                  dir="ltr"
                  required
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-2xl bg-warning/10 border border-warning/25 px-3 py-2.5 text-xs font-cairo text-foreground/80">
              <AlertCircle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
              <span>بعد التسجيل، يتم تفعيل حسابك فور موافقة إدارة المدرسة</span>
            </div>

            <Button
              type="button"
              onClick={handleNextStep}
              variant="premium"
              className="w-full h-[52px] rounded-2xl font-cairo text-base"
            >
              <span className="flex items-center gap-2">
                متابعة لربط التلميذ
                <ArrowLeft className="h-5 w-5" />
              </span>
            </Button>
          </motion.div>
        ) : (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 16 }}
            transition={{ duration: 0.2 }}
            className="space-y-3.5"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="reg-school-id" className="text-sm font-semibold font-cairo">
                  الرقم المدرسي للتلميذ (16 رقماً)
                </Label>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      onClick={(e) => e.preventDefault()}
                      aria-label="أين أجد الرقم المدرسي؟"
                      className="inline-flex items-center gap-1 text-xs font-cairo text-primary hover:underline"
                    >
                      <Info className="h-3.5 w-3.5" />
                      أين أجده؟
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs p-3 font-cairo text-right z-50">
                    <p className="text-xs leading-relaxed">
                      يوجد الرقم المدرسي في كشف النقاط، أو الشهادة المدرسية، أو يمكنك طلبه من إدارة المدرسة.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <div className="relative">
                <Hash className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="reg-school-id"
                  type="text"
                  inputMode="numeric"
                  placeholder="16 رقماً"
                  value={formData.nationalSchoolId}
                  onChange={(e) =>
                    setFormData({ ...formData, nationalSchoolId: sanitizeSchoolId(e.target.value) })
                  }
                  className={`auth-input pr-11 pl-11 text-left tracking-wider ${
                    studentValidation.isValid === true
                      ? "border-success focus-visible:border-success"
                      : studentValidation.isValid === false
                        ? "border-destructive focus-visible:border-destructive"
                        : ""
                  }`}
                  dir="ltr"
                  maxLength={16}
                  required
                />
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
                  {studentValidation.isChecking ? (
                    <Loader2 className="h-4 w-4 text-muted-foreground animate-spin" />
                  ) : studentValidation.isValid === true ? (
                    <CheckCircle2 className="h-5 w-5 text-success" />
                  ) : studentValidation.isValid === false ? (
                    <XCircle className="h-5 w-5 text-destructive" />
                  ) : null}
                </div>
              </div>
              {studentValidation.isValid === true && studentValidation.studentName && (
                <p className="flex items-center gap-1.5 text-xs font-cairo text-success bg-success/10 rounded-xl px-3 py-1.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>تم العثور على التلميذ: <strong>{studentValidation.studentName}</strong></span>
                </p>
              )}
              {studentValidation.error && (
                <p className="flex items-center gap-1.5 text-xs font-cairo text-destructive bg-destructive/10 rounded-xl px-3 py-1.5">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>{studentValidation.error}</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password" className="text-sm font-semibold font-cairo">كلمة المرور</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="reg-password"
                  name="new-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="8 أحرف مع حرف كبير وصغير ورقم"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="auth-input pr-11 pl-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {formData.password && (
                <div className="grid grid-cols-4 gap-1 pt-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 rounded-full transition-colors ${
                        passwordStrength.passedChecks >= level
                          ? passwordStrength.strength === "strong"
                            ? "bg-success"
                            : passwordStrength.strength === "medium"
                              ? "bg-warning"
                              : "bg-destructive"
                          : "bg-muted"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-confirm-password" className="text-sm font-semibold font-cairo">تأكيد كلمة المرور</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  id="reg-confirm-password"
                  name="confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="أعد كتابة كلمة المرور"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className={`auth-input pr-11 pl-11 ${
                    formData.confirmPassword
                      ? passwordsMatch
                        ? "border-success"
                        : "border-destructive"
                      : ""
                  }`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "إخفاء تأكيد كلمة المرور" : "إظهار تأكيد كلمة المرور"}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep(1)}
                className="h-12 px-4 rounded-2xl font-cairo font-semibold"
              >
                <ArrowRight className="h-4 w-4 ml-1" />
                رجوع
              </Button>
              <Button
                type="submit"
                disabled={isLoading || !passwordsMatch || passwordStrength.strength === "weak"}
                variant="premium"
                className="flex-1 h-[52px] rounded-2xl font-cairo text-base"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    جاري التسجيل...
                  </span>
                ) : (
                  "إنشاء الحساب"
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </form>
  );
};