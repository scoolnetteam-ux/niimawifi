import * as SecureStore from 'expo-secure-store';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const LANGUAGE_KEY = 'app_language';

type LanguageCode = 'fr' | 'en' | 'ar';

const translations = {
  fr: {
    settingsTitle: 'Paramètres',
    settingsNotifications: 'Notifications',
    settingsNotificationsDescription: "Activer ou désactiver les notifications de l'application.",
    settingsTheme: 'Thème',
    settingsThemeDescription: 'Choisir entre mode clair, sombre ou système.',
    settingsLanguage: 'Langue',
    settingsLanguageDescription: "Choisir la langue de l'application.",
    settingsPayment: 'Méthode de paiement',
    settingsPaymentDescription: 'Gérer les options de paiement et les cartes enregistrées.',
    settingsSecurity: 'Sécurité',
    settingsSecurityDescription: "Gérer le verrouillage de l'application et la connexion.",
    settingsSupport: 'Aide & support',
    settingsSupportDescription: 'Consulter la FAQ ou contacter le support.',
    signOut: 'Se déconnecter',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    themeSystem: 'Système',
    langFr: 'Français',
    langEn: 'English',
    langAr: 'العربية',
    welcomeTitle: 'Bienvenue !',
    welcomeSub: 'Inscrivez-vous pour profiter d’une connexion sans frontières.',
    createAccount: 'Créer mon compte',
    signIn: 'Se connecter',
    loginTitle: 'Connexion',
    loginSubtitle: 'Connectez-vous à votre compte NIIMA\'TA.',
    loginEmail: 'Adresse e-mail',
    loginPassword: 'Mot de passe',
    loginForgotPassword: 'Mot de passe oublié ?',
    loginButton: 'Connexion',
    loginSignup: "S'inscrire",
    registerTitle: 'Inscription',
    registerSubtitle: "Rejoins la communauté NIIMATECH dès maintenant. Et profite d'une bonne connexion internet.",
    registerFullName: 'Nom complet',
    registerEmail: 'Adresse e-mail',
    registerPhone: 'Numéro de téléphone',
    registerPassword: 'Mot de passe',
    registerConfirmPassword: 'Confirmer le mot de passe',
    registerButton: 'Créer mon compte',
    registerSignin: 'Connexion',
    forgotTitle: 'Réinitialiser le mot de passe',
    forgotSubtitle: 'Saisis ton adresse e-mail. On t\'envoie un lien pour créer un nouveau mot de passe.',
    forgotButton: 'Envoyer le lien',
    forgotReturn: 'Retour',
    forgotSuccessTitle: 'Email envoyé ! 📬',
    forgotSuccessButton: 'Retour à la connexion',
    forgotChangeEmail: 'Changer l\'adresse e-mail',
    resetTitle: 'Nouveau mot de passe',
    resetSubtitle: 'Choisis un mot de passe fort pour sécuriser ton compte NIIMA\'TA.',
    resetPasswordLabel: 'Nouveau mot de passe',
    resetConfirmLabel: 'Confirmer le mot de passe',
    resetButton: 'Enregistrer le mot de passe',
    resetSuccessTitle: 'Mot de passe mis à jour ! 🎉',
    resetSuccessSubtitle: 'Ton mot de passe a été changé avec succès. Tu peux maintenant te connecter avec ton nouveau mot de passe.',
    resetLogin: 'Se connecter',
    shopGreeting: 'Boutique WiFi',
    shopSectionTitle: 'Choisir un forfait',
    shopSectionSub: 'Paiement sécurisé via iPay Money',
    shopPaymentAccepted: '💳 Moyens de paiement acceptés',
    shopBuy: 'Acheter',
    shopMyTickets: 'Mes tickets',
    ticketCodeLabel: 'Code d\'accès',
    ticketDuration: 'Durée',
    ticketData: 'Data',
    ticketPaidPrice: 'Prix payé',
    ticketPurchasedOn: 'Acheté le',
    ticketCopied: 'Copié !',
    ticketCopy: 'Copier',
    ticketShare: 'Partager',
    confirmTitle: 'Confirmer l\'achat',
    confirmPhoneLabel: 'Numéro Mobile Money (optionnel)',
    confirmPay: 'Payer',
    confirmCancel: 'Annuler',
    homeGreeting: 'Connexion WiFi',
    homeConnectButton: 'Se connecter',
    homeOtherTicket: 'Utiliser un autre ticket',
    homeHowItWorks: 'Comment ça marche ?',
    homeHow1: 'Achète un ticket WiFi auprès du revendeur ou en ligne',
    homeHow2: 'Entre le code ticket dans le champ ci-dessous',
    homeHow3: 'Clique sur Se connecter et profite d\'Internet !',
    homeTicketCode: 'Code ticket WiFi',
    homeInfoText: 'Le code ticket est fourni lors de l\'achat. Il est à usage unique.',
  },
  en: {
    settingsTitle: 'Settings',
    settingsNotifications: 'Notifications',
    settingsNotificationsDescription: 'Enable or disable app notifications.',
    settingsTheme: 'Theme',
    settingsThemeDescription: 'Choose light, dark, or system mode.',
    settingsLanguage: 'Language',
    settingsLanguageDescription: 'Choose the app language.',
    settingsPayment: 'Payment method',
    settingsPaymentDescription: 'Manage payment options and saved cards.',
    settingsSecurity: 'Security',
    settingsSecurityDescription: 'Manage app lock and login settings.',
    settingsSupport: 'Help & support',
    settingsSupportDescription: 'View FAQ or contact support.',
    signOut: 'Sign out',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    langFr: 'Français',
    langEn: 'English',
    langAr: 'العربية',
    welcomeTitle: 'Welcome!',
    welcomeSub: 'Sign up to enjoy a connection without borders.',
    createAccount: 'Create account',
    signIn: 'Sign in',
    loginTitle: 'Login',
    loginSubtitle: 'Sign in to your NIIMA\'TA account.',
    loginEmail: 'Email address',
    loginPassword: 'Password',
    loginForgotPassword: 'Forgot password?',
    loginButton: 'Sign in',
    loginSignup: 'Sign up',
    registerTitle: 'Create account',
    registerSubtitle: 'Join the NIIMATECH community now. Enjoy a reliable internet connection.',
    registerFullName: 'Full name',
    registerEmail: 'Email address',
    registerPhone: 'Phone number',
    registerPassword: 'Password',
    registerConfirmPassword: 'Confirm password',
    registerButton: 'Create account',
    registerSignin: 'Login',
    forgotTitle: 'Reset password',
    forgotSubtitle: 'Enter your email. We will send a link to create a new password.',
    forgotButton: 'Send link',
    forgotReturn: 'Back',
    forgotSuccessTitle: 'Email sent! 📬',
    forgotSuccessButton: 'Back to sign in',
    forgotChangeEmail: 'Change email address',
    resetTitle: 'New password',
    resetSubtitle: 'Choose a strong password to secure your NIIMA\'TA account.',
    resetPasswordLabel: 'New password',
    resetConfirmLabel: 'Confirm password',
    resetButton: 'Save password',
    resetSuccessTitle: 'Password updated! 🎉',
    resetSuccessSubtitle: 'Your password was changed successfully. You can now sign in with your new password.',
    resetLogin: 'Sign in',
    shopGreeting: 'WiFi Shop',
    shopSectionTitle: 'Choose a plan',
    shopSectionSub: 'Secure payment with iPay Money',
    shopPaymentAccepted: '💳 Accepted payment methods',
    shopBuy: 'Buy',
    shopMyTickets: 'My tickets',
    ticketCodeLabel: 'Access code',
    ticketDuration: 'Duration',
    ticketData: 'Data',
    ticketPaidPrice: 'Paid price',
    ticketPurchasedOn: 'Purchased on',
    ticketCopied: 'Copied!',
    ticketCopy: 'Copy',
    ticketShare: 'Share',
    confirmTitle: 'Confirm purchase',
    confirmPhoneLabel: 'Mobile Money number (optional)',
    confirmPay: 'Pay',
    confirmCancel: 'Cancel',
    homeGreeting: 'WiFi login',
    homeConnectButton: 'Connect',
    homeOtherTicket: 'Use another ticket',
    homeHowItWorks: 'How it works',
    homeHow1: 'Buy a WiFi ticket from a seller or online',
    homeHow2: 'Enter the ticket code in the field below',
    homeHow3: 'Tap Connect and enjoy internet access!',
    homeTicketCode: 'WiFi ticket code',
    homeInfoText: 'The ticket code is provided at purchase and is for one-time use.',
  },
  ar: {
    settingsTitle: 'الإعدادات',
    settingsNotifications: 'الإشعارات',
    settingsNotificationsDescription: 'تفعيل أو تعطيل إشعارات التطبيق.',
    settingsTheme: 'المظهر',
    settingsThemeDescription: 'اختر الوضع الفاتح أو الداكن أو النظام.',
    settingsLanguage: 'اللغة',
    settingsLanguageDescription: 'اختر لغة التطبيق.',
    settingsPayment: 'طريقة الدفع',
    settingsPaymentDescription: 'إدارة طرق الدفع وبطاقاتك المحفوظة.',
    settingsSecurity: 'الأمان',
    settingsSecurityDescription: 'إدارة قفل التطبيق وإعدادات تسجيل الدخول.',
    settingsSupport: 'المساعدة والدعم',
    settingsSupportDescription: 'عرض الأسئلة الشائعة أو الاتصال بالدعم.',
    signOut: 'تسجيل الخروج',
    themeLight: 'فاتح',
    themeDark: 'داكن',
    themeSystem: 'النظام',
    langFr: 'Français',
    langEn: 'English',
    langAr: 'العربية',
    welcomeTitle: 'مرحباً!',
    welcomeSub: 'سجّل الآن للحصول على اتصال بلا حدود.',
    createAccount: 'إنشاء حساب',
    signIn: 'تسجيل الدخول',
    loginTitle: 'تسجيل الدخول',
    loginSubtitle: 'سجّل الدخول إلى حساب NIIMA\'TA الخاص بك.',
    loginEmail: 'البريد الإلكتروني',
    loginPassword: 'كلمة المرور',
    loginForgotPassword: 'هل نسيت كلمة المرور؟',
    loginButton: 'تسجيل الدخول',
    loginSignup: 'إنشاء حساب',
    registerTitle: 'إنشاء حساب',
    registerSubtitle: 'انضم إلى مجتمع NIIMATECH الآن واستمتع باتصال إنترنت موثوق.',
    registerFullName: 'الاسم الكامل',
    registerEmail: 'البريد الإلكتروني',
    registerPhone: 'رقم الهاتف',
    registerPassword: 'كلمة المرور',
    registerConfirmPassword: 'تأكيد كلمة المرور',
    registerButton: 'إنشاء حساب',
    registerSignin: 'تسجيل الدخول',
    forgotTitle: 'إعادة تعيين كلمة المرور',
    forgotSubtitle: 'أدخل بريدك الإلكتروني. سنرسل رابطًا لإنشاء كلمة مرور جديدة.',
    forgotButton: 'إرسال الرابط',
    forgotReturn: 'رجوع',
    forgotSuccessTitle: 'تم إرسال البريد الإلكتروني! 📬',
    forgotSuccessButton: 'العودة إلى تسجيل الدخول',
    forgotChangeEmail: 'تغيير البريد الإلكتروني',
    resetTitle: 'كلمة مرور جديدة',
    resetSubtitle: 'اختر كلمة مرور قوية لتأمين حساب NIIMA\'TA الخاص بك.',
    resetPasswordLabel: 'كلمة مرور جديدة',
    resetConfirmLabel: 'تأكيد كلمة المرور',
    resetButton: 'حفظ كلمة المرور',
    resetSuccessTitle: 'تم تحديث كلمة المرور! 🎉',
    resetSuccessSubtitle: 'تم تغيير كلمة المرور بنجاح. يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة.',
    resetLogin: 'تسجيل الدخول',
    shopGreeting: 'متجر واي فاي',
    shopSectionTitle: 'اختر خطة',
    shopSectionSub: 'دفع آمن عبر iPay Money',
    shopPaymentAccepted: '💳 طرق الدفع المقبولة',
    shopBuy: 'شراء',
    shopMyTickets: 'تذاكري',
    ticketCodeLabel: 'رمز الدخول',
    ticketDuration: 'المدة',
    ticketData: 'البيانات',
    ticketPaidPrice: 'السعر المدفوع',
    ticketPurchasedOn: 'تم الشراء في',
    ticketCopied: 'تم النسخ!',
    ticketCopy: 'نسخ',
    ticketShare: 'مشاركة',
    confirmTitle: 'تأكيد الشراء',
    confirmPhoneLabel: 'رقم موبايل موني (اختياري)',
    confirmPay: 'الدفع',
    confirmCancel: 'إلغاء',
    homeGreeting: 'تسجيل واي فاي',
    homeConnectButton: 'الاتصال',
    homeOtherTicket: 'استخدام تذكرة أخرى',
    homeHowItWorks: 'كيف يعمل',
    homeHow1: 'اشترِ تذكرة واي فاي من البائع أو عبر الإنترنت',
    homeHow2: 'أدخل رمز التذكرة في الحقل أدناه',
    homeHow3: 'انقر فوق الاتصال واستمتع بالإنترنت!',
    homeTicketCode: 'رمز تذكرة الواي فاي',
    homeInfoText: 'رمز التذكرة يتم توفيره عند الشراء وهو للاستخدام مرة واحدة.',
  },
} as const;

type TranslationKey = keyof (typeof translations)['fr'];

type LanguageContextType = {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: TranslationKey | string) => string;
};

const LanguageContext = createContext<LanguageContextType>({
  language: 'fr',
  setLanguage: () => {},
  t: key => translations.fr[key],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<LanguageCode>('fr');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadSavedLanguage = async () => {
      try {
        const savedLanguage = await SecureStore.getItemAsync(LANGUAGE_KEY);
        if (isMounted && (savedLanguage === 'fr' || savedLanguage === 'en' || savedLanguage === 'ar')) {
          setLanguage(savedLanguage);
        }
      } catch (error) {
        console.warn('Erreur lecture langue :', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadSavedLanguage();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!loading) {
      SecureStore.setItemAsync(LANGUAGE_KEY, language).catch(error => {
        console.warn('Erreur sauvegarde langue :', error);
      });
    }
  }, [language, loading]);

  const t = useCallback((key: TranslationKey | string) => {
    return translations[language][key as TranslationKey] ?? key;
  }, [language]);

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
