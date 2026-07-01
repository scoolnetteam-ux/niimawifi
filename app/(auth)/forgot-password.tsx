// app/(auth)/forgot-password.tsx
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

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>('form');
  const [emailError, setEmailError] = useState('');

  const { theme } = useTheme();
  const themeStyles = {
    background: Colors[theme].background,
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    input: Colors[theme].input,
    border: Colors[theme].border,
    card: Colors[theme].card,
  };

  const isValid = email.includes('@') && email.includes('.');

  const handleSend = async () => {
    if (!isValid) {
      setEmailError('Adresse e-mail invalide.');
      return;
    }
    setEmailError('');
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'niima1:///(auth)/reset-password',
      });
      if (error) throw error;
      setStep('success');
    } catch (error: any) {
      const msg = error.message?.toLowerCase() || '';
      if (msg.includes('rate limit') || msg.includes('too many')) {
        setEmailError('Trop de tentatives. Attends quelques minutes.');
      } else if (msg.includes('network') || msg.includes('fetch')) {
        setEmailError('Erreur réseau. Vérifie ta connexion.');
      } else {
        // On affiche toujours le succès pour ne pas révéler si l'email existe
        setStep('success');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: themeStyles.background }]}> 
      <KeyboardAvoidingView style={[styles.flex, { backgroundColor: themeStyles.background }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={themeStyles.background} />

  

        <View style={[styles.container, { backgroundColor: themeStyles.background }]}> 

          {step === 'form' ? (
            <>
              {/* Illustration */}
              <View style={styles.iconWrapper}>
                <View style={styles.iconCircle}>
                  <Ionicons name="lock-open-outline" size={48} color="#02c2fe" />
                </View>
              </View>

              {/* Texte */}
              <Text style={[styles.title, { color: themeStyles.text }]}>Réinitialiser le mot de passe</Text>
              <Text style={[styles.subtitle, { color: themeStyles.secondaryText }]}> 
                Saisis ton adresse e-mail. On t'envoie un lien pour créer un nouveau mot de passe.
              </Text>

              {/* Champ email */}
              <View style={styles.fieldWrapper}>
                <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Adresse e-mail</Text>
                <View style={[styles.inputBox, focused && styles.inputBoxFocused, !!emailError && styles.inputBoxError, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}>
                  <Ionicons name="mail-outline" size={18} color={emailError ? '#e53935' : '#8a9ba8'} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.input, { color: themeStyles.text }]}
                    placeholder="exemple@email.com"
                    placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={email}
                    onChangeText={v => { setEmail(v); setEmailError(''); }}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                  />
                  {emailError ? (
                    <Ionicons name="close-circle" size={18} color="#e53935" />
                  ) : isValid ? (
                    <Ionicons name="checkmark-circle" size={18} color="#66bb6a" />
                  ) : null}
                </View>
                <ErrorMsg text={emailError} />
              </View>

              {/* Bouton envoyer */}
              <TouchableOpacity
                style={[styles.btnPrimary, !isValid && styles.btnDisabled]}
                onPress={handleSend}
                activeOpacity={0.85}
                disabled={!isValid || loading}
              >
                <Ionicons name="send-outline" size={18} color={isValid ? '#fff' : '#b0bec5'} style={styles.btnIcon} />
                <Text style={[styles.btnPrimaryText, !isValid && styles.btnDisabledText]}>
                  Envoyer le lien
                </Text>
              </TouchableOpacity>

              {/* Retour login */}
              <TouchableOpacity style={styles.backToLogin} onPress={() => router.push('/(auth)/login')}>
                <Ionicons name="arrow-back-outline" size={15} color={Colors[theme].tint} />
                <Text style={[styles.backToLoginText, { color: Colors[theme].tint }]}>Retour</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Succès */}
              <View style={styles.iconWrapper}>
                <View style={styles.iconCircleSuccess}>
                  <Ionicons name="mail-outline" size={48} color="#66bb6a" />
                </View>
              </View>

              <Text style={[styles.title, { color: themeStyles.text }]}>Email envoyé ! 📬</Text>
              <Text style={[styles.subtitle, { color: themeStyles.secondaryText }]}> 
                Si un compte existe avec <Text style={[styles.emailHighlight, { color: Colors[theme].tint }]}>{email}</Text>, tu recevras un lien de réinitialisation dans quelques secondes.{'\n\n'}
                Pense à vérifier tes spams.
              </Text>

              <View style={[styles.infoBox, { backgroundColor: themeStyles.card, borderColor: themeStyles.border }]}> 
                <Ionicons name="information-circle-outline" size={18} color={Colors[theme].tint} />
                <Text style={[styles.infoText, { color: themeStyles.secondaryText }]}>Le lien expire dans 1 heure.</Text>
              </View>

              <TouchableOpacity
                style={styles.btnPrimary}
                onPress={() => router.push('/(auth)/login')}
                activeOpacity={0.85}
              >
                <Ionicons name="log-in-outline" size={18} color="#fff" style={styles.btnIcon} />
                <Text style={styles.btnPrimaryText}>Retour à la connexion</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnSecondary, { backgroundColor: themeStyles.input }]}
                onPress={() => { setStep('form'); setEmail(''); }}
                activeOpacity={0.85}
              >
                <Text style={[styles.btnSecondaryText, { color: themeStyles.text }]}>Changer l'adresse e-mail</Text>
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
  container: { flex: 1, paddingHorizontal: 24, paddingTop: 40, alignItems: 'center' },
  iconWrapper: { marginBottom: 28 },
  iconCircle: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#02c2fe',
  },
  iconCircleSuccess: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#f0fff4', justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#66bb6a',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#2e3b3c', textAlign: 'center', marginBottom: 12 },
  subtitle: { fontSize: 14, color: '#8a9ba8', textAlign: 'center', lineHeight: 22, marginBottom: 28 },
  emailHighlight: { color: '#02c2fe', fontWeight: '700' },
  fieldWrapper: { width: '100%', marginBottom: 20 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: '#2e3b3c', marginBottom: 6 },
  inputBox: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f1f2',
    borderRadius: 12, paddingHorizontal: 14, height: 50,
    borderWidth: 1.5, borderColor: 'transparent',
  },
  inputBoxFocused: { borderColor: '#02c2fe', backgroundColor: '#f7fdff' },
  inputBoxError: { borderColor: '#e53935', backgroundColor: '#fff5f5' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#2e3b3c' },
  btnPrimary: {
    width: '100%', backgroundColor: '#02c2fe', borderRadius: 14, height: 52,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    shadowColor: '#02c2fe', shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35, shadowRadius: 12, elevation: 6, marginBottom: 12,
  },
  btnDisabled: { backgroundColor: '#f0f1f2', shadowOpacity: 0, elevation: 0 },
  btnPrimaryText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  btnDisabledText: { color: '#b0bec5' },
  btnIcon: { marginRight: 8 },
  btnSecondary: {
    width: '100%', backgroundColor: '#f0f1f2', borderRadius: 14, height: 52,
    justifyContent: 'center', alignItems: 'center',
  },
  btnSecondaryText: { color: '#2e3b3c', fontSize: 15, fontWeight: '600' },
  backToLogin: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  backToLoginText: { fontSize: 14, fontWeight: '600', color: '#02c2fe' },
  infoBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#e8f9ff', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#02c2fe', width: '100%', marginBottom: 24,
  },
  infoText: { fontSize: 13, color: '#2e3b3c', fontWeight: '500' },
});
