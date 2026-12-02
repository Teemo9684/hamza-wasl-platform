export interface PasswordStrengthResult {
  checks: {
    length: boolean;
    uppercase: boolean;
    lowercase: boolean;
    number: boolean;
  };
  strength: "weak" | "medium" | "strong";
  passedChecks: number;
}

export const checkPasswordStrength = (password: string): PasswordStrengthResult => {
  const checks = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
  };

  const passedChecks = Object.values(checks).filter(Boolean).length;

  return {
    checks,
    strength: passedChecks === 4 ? "strong" : passedChecks >= 2 ? "medium" : "weak",
    passedChecks,
  };
};

export const sanitizeSchoolId = (value: string): string => value.replace(/\D/g, "").slice(0, 16);

export const validateParentStepOne = (data: {
  fullName: string;
  email: string;
  phone: string;
}): string | null => {
  if (!data.fullName.trim()) {
    return "يرجى إدخال الاسم الكامل";
  }
  const cleanPhone = data.phone.replace(/\s+/g, "");
  if (!/^[0-9+()-]+$/.test(cleanPhone) || cleanPhone.replace(/\D/g, "").length < 10) {
    return "يرجى إدخال رقم هاتف صحيح (10 أرقام على الأقل)";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    return "يرجى إدخال بريد إلكتروني صحيح";
  }
  return null;
};

export const getArabicRegistrationError = (error: unknown): { title: string; description: string } => {
  const errObj = error as { message?: string; errors?: Array<{ path?: string[]; message?: string }> };
  const errorMessage = typeof error === "string" ? error : errObj?.message || "";
  const errorLower = errorMessage.toLowerCase();

  if (errObj?.errors?.[0]) {
    const zodError = errObj.errors[0];
    if (zodError.path?.includes("email")) {
      return { title: "البريد الإلكتروني غير صحيح", description: "تأكد من كتابة البريد بالشكل الصحيح (مثال: name@email.com)" };
    }
    if (zodError.path?.includes("password")) {
      return { title: "كلمة المرور ضعيفة", description: "يجب أن تكون 8 أحرف على الأقل مع حرف كبير وصغير ورقم" };
    }
    if (zodError.path?.includes("phone")) {
      return { title: "رقم الهاتف غير صحيح", description: "أدخل رقم هاتف صحيح مكون من 10 أرقام على الأقل" };
    }
    if (zodError.path?.includes("full_name")) {
      return { title: "الاسم مطلوب", description: "يرجى إدخال الاسم الكامل" };
    }
    if (zodError.path?.includes("national_school_id")) {
      return { title: "الرقم المدرسي غير صحيح", description: "الرقم المدرسي يجب أن يتكون من 16 رقماً" };
    }
    return { title: "بيانات غير مكتملة", description: zodError.message || "يرجى التحقق من جميع الحقول" };
  }

  if (errorLower.includes("user already registered") || errorLower.includes("already been registered")) {
    return { title: "البريد مسجل مسبقاً", description: "هذا البريد مستخدم بالفعل. جرّب تسجيل الدخول" };
  }
  if (errorLower.includes("invalid email")) {
    return { title: "البريد غير صالح", description: "تأكد من كتابة البريد الإلكتروني بالشكل الصحيح" };
  }
  if (errorLower.includes("rate limit") || errorLower.includes("too many")) {
    return { title: "انتظر قليلاً", description: "حاولت عدة مرات، انتظر بضع دقائق ثم أعد المحاولة" };
  }
  if (errorLower.includes("network") || errorLower.includes("fetch")) {
    return { title: "خطأ في الاتصال", description: "تحقق من اتصالك بالإنترنت وحاول مجدداً" };
  }
  if (errorLower.includes("student not found") || errorLower.includes("التلميذ غير موجود")) {
    return { title: "التلميذ غير موجود", description: "لم يتم العثور على تلميذ بهذا الرقم المدرسي. تأكد من الرقم أو راجع الإدارة" };
  }

  return { title: "حدث خطأ", description: errorMessage || "حدث خطأ غير متوقع، حاول مجدداً" };
};