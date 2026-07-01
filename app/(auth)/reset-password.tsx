// app/(auth)/reset-password.tsx
import LoadingOverlay from '@/components/LoadingOverlay';
import { Colors } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    KeyboardAvoidingView, Platform,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

type Step = 'form' | 'success';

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

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; general?: string }>({});
  const { theme } = useTheme();
  const themeStyles = {
    background: Colors[theme].background,
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    input: Colors[theme].input,
    border: Colors[theme].border,
    card: Colors[theme].card,
  };

  const passwordMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const isValid = password.length >= 6 && passwordMatch;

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

  const handleReset = async () => {
    const e: typeof errors = {};
    if (password.length < 6) e.password = 'Minimum 6 caractères requis.';
    if (!passwordMatch) e.confirm = 'Les mots de passe ne correspondent pas.';
    if (Object.keys(e).length > 0) { setErrors(e); return; }

    setErrors({});
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setStep('success');
    } catch (error: any) {
      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('same password')) {
        setErrors({ password: 'Le nouveau mot de passe doit être différent de l\'ancien.' });
      } else if (msg.includes('weak password')) {
        setErrors({ password: 'Mot de passe trop faible. Ajoute des chiffres ou caractères spéciaux.' });
      } else if (msg.includes('network') || msg.includes('fetch')) {
        setErrors({ general: 'Erreur réseau. Vérifie ta connexion.' });
      } else {
        setErrors({ general: 'Une erreur est survenue. Réessaie.' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: themeStyles.background }]}> 
      <KeyboardAvoidingView style={[styles.flex, { backgroundColor: themeStyles.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={themeStyles.background} />

        {/* Header */}
        <View style={[styles.header, { borderBottomColor: themeStyles.border }]}> 
          <View style={{ width: 36 }} />
          <Text style={[styles.headerTitle, { color: themeStyles.text }]}>Nouveau mot de passe</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={[styles.container, { backgroundColor: themeStyles.background }]}> 

          {step === 'form' ? (
            <>
              {/* Icône */}
              <View style={styles.iconWrapper}>
                <View style={styles.iconCircle}>
                  <Ionicons name="key-outline" size={48} color="#02c2fe" />
                </View>
              </View>

              <Text style={[styles.title, { color: themeStyles.text }]}>Nouveau mot de passe</Text>
              <Text style={[styles.subtitle, { color: themeStyles.secondaryText }]}> 
                Choisis un mot de passe fort pour sécuriser ton compte NIIMA'TA.
              </Text>

              {/* Erreur générale */}
              {errors.general && (
                <View style={[styles.generalError, { backgroundColor: theme === 'dark' ? '#3c1e1e' : '#fff0f0', borderColor: theme === 'dark' ? '#7a3d3d' : '#ffcccc' }]}>
                  <Ionicons name="alert-circle" size={16} color="#e53935" />
                  <Text style={[styles.generalErrorText, { color: theme === 'dark' ? '#ffb3b8' : '#e53935' }]}>{errors.general}</Text>
                </View>
              )}

              {/* Nouveau mot de passe */}
              <View style={styles.fieldWrapper}>
                <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Nouveau mot de passe</Text>
                <View style={[styles.inputBox, focused === 'pass' && styles.inputBoxFocused, !!errors.password && styles.inputBoxError, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}> 
                  <Ionicons name="lock-closed-outline" size={18} color={errors.password ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: themeStyles.text }]}
                    placeholder="Minimum 6 caractères"
                    placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={v => { setPassword(v); setErrors(p => ({ ...p, password: undefined })); }}
                    onFocus={() => setFocused('pass')}
                    onBlur={() => setFocused(null)}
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

              {/* Confirmer */}
              <View style={styles.fieldWrapper}>
                <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Confirmer le mot de passe</Text>
                <View style={[
                  styles.inputBox,
                  focused === 'confirm' && styles.inputBoxFocused,
                  (passwordMismatch || !!errors.confirm) && styles.inputBoxError,
                  passwordMatch && styles.inputBoxSuccess,
                  { backgroundColor: themeStyles.input, borderColor: themeStyles.border },
                ]}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={passwordMismatch ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: themeStyles.text }]}
                    placeholder="Répéter le mot de passe"
                    placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                    secureTextEntry={!showConfirm}
                    value={confirmPassword}
                    onChangeText={v => { setConfirmPassword(v); setErrors(p => ({ ...p, confirm: undefined })); }}
                    onFocus={() => setFocused('confirm')}
                    onBlur={() => setFocused(null)}
                  />
                  <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeBtn}>
                    <Ionicons
                      name={passwordMatch ? 'checkmark-circle' : showConfirm ? 'eye-outline' : 'eye-off-outline'}
                      size={20} color={passwordMatch ? '#66bb6a' : '#8a9ba8'}
                    />
                  </TouchableOpacity>
                </View>
                {(passwordMismatch || errors.confirm) && (
                  <ErrorMsg text={errors.confirm || 'Les mots de passe ne correspondent pas.'} />
                )}
              </View>

              {/* Bouton */}
              <TouchableOpacity
                style={[styles.btnPrimary, !isValid && styles.btnDisabled]}
                onPress={handleReset}
                activeOpacity={0.85}
                disabled={!isValid || loading}
              >
                <Ionicons name="checkmark-circle-outline" size={20} color={isValid ? '#fff' : '#b0bec5'} style={styles.btnIcon} />
                <Text style={[styles.btnPrimaryText, !isValid && styles.btnDisabledText]}>
                  Enregistrer le mot de passe
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Succès */}
              <View style={styles.iconWrapper}>
                <View style={[styles.iconCircleSuccess, { backgroundColor: themeStyles.card, borderColor: themeStyles.tint }]}> 
                  <Ionicons name="checkmark-circle-outline" size={56} color="#66bb6a" />
                </View>
              </View>

              <Text style={[styles.title, { color: themeStyles.text }]}>Mot de passe mis à jour ! 🎉</Text>
              <Text style={[styles.subtitle, { color: themeStyles.secondaryText }]}> 
                Ton mot de passe a été changé avec succès.{'\n'}
                Tu peux maintenant te connecter avec ton nouveau mot de passe.
              </Text>

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={() => router.replace('/(auth)/login')}
                activeOpacity={0.85}
              >
                <Ionicons name="log-in-outline" size={20} color="#fff" style={styles.btnIcon} />
                <Text style={styles.btnPrimaryText}>Se connecter</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </KeyboardAvoidingView>

      <LoadingOverlay visible={loading} />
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
  headerTitle: { fontSize: 17, fontWeight: '700', color: '#2e3b3c' },
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 36, alignItems: 'center' },
  iconWrapper: { marginBottom: 24 },
  iconCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#02c2fe',
  },
  iconCircleSuccess: {
    width: 110, height: 110, borderRadius: 55,
    backgroundColor: '#f0fff4', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#66bb6a',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#2e3b3c', textAlign: 'center', marginBottom: 10 },
  subtitle: { fontSize: 14, color: '#8a9ba8', textAlign: 'center', lineHeight: 22, marginBottom: 24 },
  generalError: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#fff0f0', borderRadius: 10, borderWidth: 1,
    borderColor: '#ffcccc', padding: 12, marginBottom: 16, width: '100%',
  },
  generalErrorText: { fontSize: 13, color: '#e53935', flex: 1, fontWeight: '500' },
  fieldWrapper: { width: '100%', marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#2e3b3c', marginBottom: 6 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f1f2',
    borderRadius: 12, paddingHorizontal: 14, height: 50,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  inputBoxFocused: { borderColor: '#02c2fe', backgroundColor: '#f7fdff' },
  inputBoxError: { borderColor: '#e53935', backgroundColor: '#fff5f5' },
  inputBoxSuccess: { borderColor: '#66bb6a', backgroundColor: '#f5fff5' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#2e3b3c' },
  eyeBtn: { padding: 4 },
  strengthContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 8 },
  strengthBars: { flexDirection: 'row', gap: 3, flex: 1 },
  strengthBar: { flex: 1, height: 3, borderRadius: 2 },
  strengthLabel: { fontSize: 11, fontWeight: '600', minWidth: 66, textAlign: 'right' },
  btnPrimary: {
    width: '100%', backgroundColor: '#02c2fe', borderRadius: 14, height: 52,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    shadowColor: '#02c2fe', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 6, marginTop: 8,
  },
  btnDisabled: { backgroundColor: '#f0f1f2', shadowOpacity: 0, elevation: 0 },
  btnPrimaryText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  btnDisabledText: { color: '#b0bec5' },
  btnIcon: { marginRight: 8 },
});
