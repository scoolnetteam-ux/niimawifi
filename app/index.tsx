import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Dimensions, Image, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const { width } = Dimensions.get('window');

export default function WelcomeScreen() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const { theme } = useTheme();

  useEffect(() => {
    if (!loading && user) {
      router.replace('/(tabs)/home');
    }
  }, [loading, user, router]);

  if (loading || user) {
    return (
      <View style={[styles.container, { backgroundColor: Colors[theme].background }]}> 
        <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={Colors[theme].background} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: Colors[theme].background }]}> 
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={Colors[theme].background} />

      {/* ── Logo ── */}
      <View style={styles.logoContainer}>
        <Text style={styles.logoMain}>NIIMA</Text>
        <Text style={styles.logoAccent}>'TA</Text>
      </View>

      {/* ── Illustration ── */}
      <View style={styles.illustrationContainer}>
        <Image
          source={require('@/assets/images/welcome.png')}
          style={{ width: width * 0.85, height: width * 0.85 }}
          resizeMode="contain"
        />
      </View>

      {/* ── Tagline ── */}
      <View style={styles.taglineContainer}>
        <Text style={styles.taglineTitle}>{t('welcomeTitle')}</Text>
        <Text style={styles.taglineSub}>
          {t('welcomeSub')}
        </Text>
      </View>

      {/* ── Boutons ── */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          style={styles.btnPrimary}
          onPress={() => router.push('/(auth)/register')}
          activeOpacity={0.85}
        >
          <Text style={styles.btnPrimaryText}>{t('createAccount')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.btnSecondary}
          onPress={() => router.push('/(auth)/login')}
          activeOpacity={0.85}
        >
          <Text style={styles.btnSecondaryText}>{t('signIn')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  logoMain: {
    fontSize: 34,
    fontWeight: '900',
    color: '#2e3b3c',
    letterSpacing: 2,
  },
  logoAccent: {
    fontSize: 34,
    fontWeight: '900',
    color: '#02c2fe',
    letterSpacing: 2,
  },
  illustrationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  taglineContainer: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 12,
  },
  taglineTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#2e3b3c',
    marginBottom: 8,
    textAlign: 'center',
  },
  taglineSub: {
    fontSize: 15,
    color: '#8a9ba8',
    textAlign: 'center',
    lineHeight: 22,
  },
  buttonsContainer: {
    width: '100%',
    paddingBottom: 40,
    gap: 14,
  },
  btnPrimary: {
    backgroundColor: '#02c2fe',
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#02c2fe',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  btnPrimaryText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  btnSecondary: {
    backgroundColor: '#f0f1f2',
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnSecondaryText: {
    color: '#2e3b3c',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
