// app/(auth)/register.tsx
import LoadingOverlay from '@/components/LoadingOverlay';
import { Colors } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  KeyboardAvoidingView, Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

WebBrowser.maybeCompleteAuthSession();

function GoogleLogo({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </Svg>
  );
}

function Divider() {
  return (
    <View style={dividerStyles.container}>
      <View style={dividerStyles.line} />
      <Text style={dividerStyles.text}>ou</Text>
      <View style={dividerStyles.line} />
    </View>
  );
}
const dividerStyles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', marginVertical: 14 },
  line: { flex: 1, height: 1, backgroundColor: '#e0e0e0' },
  text: { marginHorizontal: 12, fontSize: 13, color: '#8a9ba8', fontWeight: '500' },
});

// ── Traduction des erreurs Supabase ────────────────────────────
type FieldErrors = {
  fullName?: string;
  email?: string;
  phone?: string;
  password?: string;
  confirmPassword?: string;
  general?: string;
};

function parseSupabaseError(message: string): FieldErrors {
  const msg = message.toLowerCase();

  if (msg.includes('user already registered') || msg.includes('already been registered') || msg.includes('email address is already')) {
    return { email: 'Un compte existe déjà avec cet email.' };
  }
  if (msg.includes('invalid email')) {
    return { email: 'Adresse e-mail invalide.' };
  }
  if (msg.includes('password should be at least')) {
    return { password: 'Le mot de passe doit contenir au moins 6 caractères.' };
  }
  if (msg.includes('signup is disabled')) {
    return { general: 'Les inscriptions sont temporairement désactivées.' };
  }
  if (msg.includes('email rate limit')) {
    return { general: 'Trop de tentatives. Réessaie dans quelques minutes.' };
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return { general: 'Erreur réseau. Vérifie ta connexion internet.' };
  }
  return { general: 'Une erreur est survenue. Réessaie.' };
}

// ── Composant message d'erreur ─────────────────────────────────
function ErrorMsg({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <View style={errStyles.row}>
      <Ionicons name="alert-circle" size={13} color="#e53935" />
      <Text style={errStyles.text}>{text}</Text>
    </View>
  );
}
const errStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 4, marginLeft: 2, gap: 4 },
  text: { fontSize: 11, color: '#e53935', flex: 1 },
});

export default function RegisterScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const passwordMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const isFormValid =
    fullName.trim().length > 1 &&
    email.includes('@') &&
    phone.length >= 8 &&
    password.length >= 6 &&
    passwordMatch;
  const isLoading = loading || googleLoading;
  const { theme } = useTheme();
  const themeStyles = {
    background: Colors[theme].background,
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    input: Colors[theme].input,
    border: Colors[theme].border,
    card: Colors[theme].card,
  };

  // Effacer l'erreur d'un champ quand l'utilisateur retape
  const clearError = (field: keyof FieldErrors) => {
    setErrors(prev => ({ ...prev, [field]: undefined, general: undefined }));
  };

  // ── Validation locale avant envoi ─────────────────────────
  const validateLocally = (): FieldErrors => {
    const e: FieldErrors = {};
    if (fullName.trim().length < 2) e.fullName = 'Entrez votre nom complet.';
    if (!email.includes('@') || !email.includes('.')) e.email = 'Adresse e-mail invalide.';
    if (phone.length < 8) e.phone = 'Numéro de téléphone invalide.';
    if (password.length < 6) e.password = 'Minimum 6 caractères requis.';
    if (password !== confirmPassword) e.confirmPassword = 'Les mots de passe ne correspondent pas.';
    return e;
  };

  const getStrength = () => {
    if (password.length === 0) return 0;
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  };
  const strength = getStrength();
  const strengthLabel = ['', 'Très faible', 'Faible', 'Moyen', 'Fort', 'Très fort'][strength];
  const strengthColor = ['#ccc', '#e53935', '#ff9800', '#ffc107', '#66bb6a', '#02c2fe'][strength];

  // ── Inscription Email ──────────────────────────────────────
  const handleRegister = async () => {
    const localErrors = validateLocally();
    if (Object.keys(localErrors).length > 0) {
      setErrors(localErrors);
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone } },
      });
      if (error) throw error;
      router.replace('/(tabs)/home');
    } catch (error: any) {
      setErrors(parseSupabaseError(error.message || ''));
    } finally {
      setLoading(false);
    }
  };

  // ── Inscription Google ─────────────────────────────────────
  const handleGoogleRegister = async () => {
    setErrors({});
    setGoogleLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: 'niima1://(tabs)/home', skipBrowserRedirect: true },
      });
      if (error) throw error;
      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(data.url, 'niima1://(tabs)/home');
        if (result.type === 'success') {
          const params = new URLSearchParams(result.url.split('#')[1]);
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');
          if (accessToken && refreshToken) {
            await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
            router.replace('/(tabs)/home');
          }
        }
      }
    } catch (error: any) {
      setErrors({ general: 'Connexion Google échouée. Réessaie.' });
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: themeStyles.background }]}> 
      <KeyboardAvoidingView style={[styles.flex, { backgroundColor: themeStyles.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={themeStyles.background} />

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: themeStyles.border }]}> 
          <TouchableOpacity style={[styles.backBtn, { backgroundColor: themeStyles.card }]} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={20} color={themeStyles.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: themeStyles.text }]}>Inscription</Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <Text style={[styles.headerLink, { color: themeStyles.secondaryText }]}>Connexion</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={[styles.scrollContent, { backgroundColor: themeStyles.background }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Logo */}
          <View style={[styles.brandBanner, { backgroundColor: themeStyles.card }]}> 
            <Text style={[styles.logoMain, { color: themeStyles.text }]}>NIIMA</Text>
            <Text style={[styles.logoAccent, { color: '#02c2fe' }] }>'TA</Text>
          </View>

          {/* Titre */}
          <View style={styles.welcomeBlock}>
            <Text style={[styles.welcomeTitle, { color: themeStyles.text }]}>Créez votre compte 🚀</Text>
            <Text style={[styles.welcomeSub, { color: themeStyles.secondaryText }]}>Rejoins la communauté NIIMATECH dès maintenant. Et profiter d'une bonne connexion internet</Text>
          </View>

          {/* Erreur générale */}
          {errors.general && (
            <View style={[styles.generalError, { backgroundColor: theme === 'dark' ? '#3c1e1e' : '#fff0f0', borderColor: theme === 'dark' ? '#7a3d3d' : '#ffcccc' }]}>
              <Ionicons name="alert-circle" size={16} color="#e53935" />
              <Text style={[styles.generalErrorText, { color: theme === 'dark' ? '#ffb3b8' : '#e53935' }]}>{errors.general}</Text>
            </View>
          )}

          <View style={styles.form}>

            {/* Nom complet */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Nom complet</Text>
              <View style={[styles.inputBox, focused === 'name' && styles.inputBoxFocused, !!errors.fullName && styles.inputBoxError, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}>
                <Ionicons name="person-outline" size={18} color={errors.fullName ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: themeStyles.text }]}
                  placeholder="Votre nom complet"
                  placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                  autoCapitalize="words" value={fullName}
                  onChangeText={v => { setFullName(v); clearError('fullName'); }}
                  onFocus={() => setFocused('name')} onBlur={() => setFocused(null)}
                />
              </View>
              <ErrorMsg text={errors.fullName} />
            </View>

            {/* Email */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Adresse e-mail</Text>
              <View style={[styles.inputBox, focused === 'email' && styles.inputBoxFocused, !!errors.email && styles.inputBoxError, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}> 
                <Ionicons name="mail-outline" size={18} color={errors.email ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: themeStyles.text }]} placeholder="Votre adresse e-mail" placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                  keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
                  value={email}
                  onChangeText={v => { setEmail(v); clearError('email'); }}
                  onFocus={() => setFocused('email')} onBlur={() => setFocused(null)}
                />
                {errors.email && <Ionicons name="close-circle" size={18} color="#e53935" />}
              </View>
              <ErrorMsg text={errors.email} />
            </View>

            {/* Téléphone */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Numéro de téléphone</Text>
              <View style={[styles.inputBox, focused === 'phone' && styles.inputBoxFocused, !!errors.phone && styles.inputBoxError, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}> 
                <View style={styles.dialCodeWrapper}>
                  <Text style={styles.flagEmoji}>🇳🇪</Text>
                  <Text style={[styles.dialCode, { color: themeStyles.text }]}>+227</Text>
                  <View style={styles.dialDivider} />
                </View>
                <TextInput
                  style={[styles.input, { color: themeStyles.text }]} placeholder="Numéro de téléphone" placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                  keyboardType="phone-pad" value={phone}
                  onChangeText={v => { setPhone(v); clearError('phone'); }}
                  onFocus={() => setFocused('phone')} onBlur={() => setFocused(null)}
                />
              </View>
              <ErrorMsg text={errors.phone} />
            </View>

            {/* Mot de passe */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Mot de passe</Text>
              <View style={[styles.inputBox, focused === 'pass' && styles.inputBoxFocused, !!errors.password && styles.inputBoxError, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}> 
                <Ionicons name="lock-closed-outline" size={18} color={errors.password ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: themeStyles.text }]} placeholder="Minimum 6 caractères" placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                  secureTextEntry={!showPassword} value={password}
                  onChangeText={v => { setPassword(v); clearError('password'); }}
                  onFocus={() => setFocused('pass')} onBlur={() => setFocused(null)}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                  <Ionicons name={showPassword ? 'eye-outline' : 'eye-off-outline'} size={20} color="#8a9ba8" />
                </TouchableOpacity>
              </View>
              <ErrorMsg text={errors.password} />
              {password.length > 0 && !errors.password && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBars}>
                    {[1,2,3,4,5].map(i => (
                      <View key={i} style={[styles.strengthBar, { backgroundColor: i <= strength ? strengthColor : '#e0e0e0' }]} />
                    ))}
                  </View>
                  <Text style={[styles.strengthLabel, { color: strengthColor }]}>{strengthLabel}</Text>
                </View>
              )}
            </View>

            {/* Confirmer mot de passe */}
            <View style={styles.fieldWrapper}>
              <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Confirmer le mot de passe</Text>
              <View style={[
                styles.inputBox,
                focused === 'confirm' && styles.inputBoxFocused,
                (passwordMismatch || !!errors.confirmPassword) && styles.inputBoxError,
                passwordMatch && styles.inputBoxSuccess,
                { backgroundColor: themeStyles.input, borderColor: themeStyles.border },
              ]}>
                <Ionicons name="shield-checkmark-outline" size={18} color={passwordMismatch ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: themeStyles.text }]} placeholder="Répéter le mot de passe" placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                  secureTextEntry={!showConfirm} value={confirmPassword}
                  onChangeText={v => { setConfirmPassword(v); clearError('confirmPassword'); }}
                  onFocus={() => setFocused('confirm')} onBlur={() => setFocused(null)}
                />
                <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeBtn}>
                  <Ionicons
                    name={passwordMatch ? 'checkmark-circle' : showConfirm ? 'eye-outline' : 'eye-off-outline'}
                    size={20} color={passwordMatch ? '#66bb6a' : '#8a9ba8'}
                  />
                </TouchableOpacity>
              </View>
              {(passwordMismatch || errors.confirmPassword) && (
                <ErrorMsg text={errors.confirmPassword || 'Les mots de passe ne correspondent pas.'} />
              )}
            </View>

            {/* Bouton Créer */}
            <TouchableOpacity
              style={[styles.btnPrimary, !isFormValid && styles.btnDisabled]}
              onPress={handleRegister} activeOpacity={0.85} disabled={isLoading}
            >
              <Ionicons name="person-add-outline" size={20} color={isFormValid ? '#fff' : '#b0bec5'} style={styles.btnIcon} />
              <Text style={[styles.btnPrimaryText, !isFormValid && styles.btnDisabledText]}>Créer mon compte</Text>
            </TouchableOpacity>

            <Divider />

            {/* Bouton Google */}
            <TouchableOpacity style={[styles.btnGoogle, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]} onPress={handleGoogleRegister} activeOpacity={0.85} disabled={isLoading}>
              <GoogleLogo size={20} />
              <Text style={[styles.btnGoogleText, { color: themeStyles.text }]}>Continuer avec Google</Text>
            </TouchableOpacity>

          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: themeStyles.secondaryText }]}>Déjà un compte ? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={[styles.footerLink, { color: Colors[theme].tint }]}>Se connecter</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>

      <LoadingOverlay visible={isLoading} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#ffffff' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 54 : 16,
    paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#f0f1f2',
  },
  backBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#f0f1f2', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#2e3b3c' },
  headerLink: { fontSize: 15, fontWeight: '600', color: '#02c2fe' },
  scrollContent: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 18, paddingBottom: 28 },
  brandBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#e8f9ff', borderRadius: 16, paddingVertical: 12, marginBottom: 16,
  },
  logoMain: { fontSize: 26, fontWeight: '900', color: '#2e3b3c', letterSpacing: 2 },
  logoAccent: { fontSize: 26, fontWeight: '900', color: '#02c2fe', letterSpacing: 2 },
  welcomeBlock: { marginBottom: 16 },
  welcomeTitle: { fontSize: 21, fontWeight: '800', color: '#2e3b3c', marginBottom: 3 },
  welcomeSub: { fontSize: 13, color: '#8a9ba8', lineHeight: 19 },
  generalError: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff0f0', borderRadius: 10, borderWidth: 1,
    borderColor: '#ffcccc', padding: 12, marginBottom: 14,
  },
  generalErrorText: { fontSize: 13, color: '#e53935', flex: 1, fontWeight: '500' },
  form: { gap: 0 },
  fieldWrapper: { marginBottom: 10 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#2e3b3c', marginBottom: 5 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f1f2',
    borderRadius: 12, paddingHorizontal: 13, height: 48, borderWidth: 1.5, borderColor: 'transparent',
  },
  inputBoxFocused: { borderColor: '#02c2fe', backgroundColor: '#f7fdff' },
  inputBoxError: { borderColor: '#e53935', backgroundColor: '#fff5f5' },
  inputBoxSuccess: { borderColor: '#66bb6a', backgroundColor: '#f5fff5' },
  inputIcon: { marginRight: 9 },
  input: { flex: 1, fontSize: 14, color: '#2e3b3c' },
  eyeBtn: { padding: 4 },
  dialCodeWrapper: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  flagEmoji: { fontSize: 16, marginRight: 4 },
  dialCode: { fontSize: 13, fontWeight: '600', color: '#2e3b3c' },
  dialDivider: { width: 1, height: 20, backgroundColor: '#c8d0d4', marginLeft: 7, marginRight: 9 },
  strengthContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 },
  strengthBars: { flexDirection: 'row', gap: 3, flex: 1 },
  strengthBar: { flex: 1, height: 3, borderRadius: 2 },
  strengthLabel: { fontSize: 11, fontWeight: '600', minWidth: 66, textAlign: 'right' },
  btnPrimary: {
    backgroundColor: '#02c2fe', borderRadius: 14, height: 52,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    shadowColor: '#02c2fe', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 6, marginTop: 4,
  },
  btnDisabled: { backgroundColor: '#f0f1f2', shadowOpacity: 0, elevation: 0 },
  btnPrimaryText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  btnDisabledText: { color: '#b0bec5' },
  btnIcon: { marginRight: 8 },
  btnGoogle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12,
    backgroundColor: '#ffffff', borderRadius: 14, height: 52, borderWidth: 1.5, borderColor: '#e0e0e0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  btnGoogleText: { fontSize: 15, fontWeight: '600', color: '#2e3b3c' },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  footerText: { fontSize: 13, color: '#8a9ba8' },
  footerLink: { fontSize: 13, fontWeight: '700', color: '#02c2fe' },
});
