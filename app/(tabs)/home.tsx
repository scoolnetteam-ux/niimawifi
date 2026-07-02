// app/(tabs)/feed.tsx
import LoadingOverlay from '@/components/LoadingOverlay';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const API_URL = 'https://parking-geometry-diocese.ngrok-free.dev';

type ConnectionStatus = 'idle' | 'connected' | 'error';

export default function FeedScreen() {
  const { user, signOut } = useAuth();
  const { mode, setMode, theme } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const router = useRouter();
  const [ticket, setTicket] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<ConnectionStatus>('idle');
  const [connectionInfo, setConnectionInfo] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSettingsVisible, setIsSettingsVisible] = useState(false);

  const isValid = ticket.trim().length >= 4;
  const themeStyles = {
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    card: Colors[theme].card,
    border: Colors[theme].border,
    input: Colors[theme].input,
    muted: Colors[theme].muted,
    background: Colors[theme].background,
  };

  useEffect(() => {
    const onBackPress = () => {
      if (isSettingsVisible) {
        setIsSettingsVisible(false);
        return true;
      }
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isSettingsVisible]);

 const openVPNConfig = async (ovpnConfig: string) => {
  try {
    const fileUri = FileSystem.documentDirectory + 'niimata.ovpn';
    await FileSystem.writeAsStringAsync(fileUri, ovpnConfig, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    const contentUri = await FileSystem.getContentUriAsync(fileUri);
    await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
      data: contentUri,
      type: 'application/x-openvpn-profile',
      flags: 1,
    });
  } catch (e) {
    Alert.alert(
      'OpenVPN Connect requis',
      "OpenVPN Connect n'est pas installé. Installe-le depuis le Play Store, puis reviens ici et entre ton ticket à nouveau pour te connecter.",
      [
        { text: 'Plus tard', style: 'cancel' },
        {
          text: 'Installer OpenVPN',
          onPress: () => Linking.openURL('market://details?id=net.openvpn.openvpn'),
        },
      ]
    );
  }
};

  const handleConnect = async () => {
    if (!isValid) return;
    setLoading(true);
    setErrorMsg('');
    setStatus('idle');

    try {
      const response = await fetch(`${API_URL}/validate-ticket`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticket: ticket.trim().toUpperCase(),
          user_id: user?.id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        setStatus('connected');
        setConnectionInfo(data);
        setTicket('');
        if (data.ovpn_config) {
          await openVPNConfig(data.ovpn_config);
        }
      } else {
        setStatus('error');
        setErrorMsg(data.message || 'Ticket invalide.');
      }
    } catch (error) {
      setStatus('error');
      setErrorMsg('Impossible de contacter le serveur. Vérifie ta connexion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: Colors[theme].background }]}>
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={Colors[theme].background} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: themeStyles.border }]}>
        <View>
          <Text style={[styles.greeting, { color: themeStyles.secondaryText }]}>{t('homeGreeting')}</Text>
          <Text style={[styles.appName, { color: themeStyles.text }]}>NIIMA<Text style={styles.appNameAccent}>'TA</Text></Text>
        </View>
        <TouchableOpacity style={styles.settingsButton} onPress={() => setIsSettingsVisible(true)}>
          <Ionicons name="settings-outline" size={24} color="#02c2fe" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Statut connecté */}
        {status === 'connected' && connectionInfo && (
          <View style={styles.successCard}>
            <Ionicons name="checkmark-circle" size={56} color="#66bb6a" />
            <Text style={styles.successTitle}>Ticket validé ! 🎉</Text>
            <Text style={styles.successSub}>
              OpenVPN Connect s'est ouvert automatiquement. Appuie sur "Connecter" pour accéder à Internet.
            </Text>
            {connectionInfo.limit_uptime && (
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={16} color="#66bb6a" />
                <Text style={styles.infoText}>Durée : {connectionInfo.limit_uptime}</Text>
              </View>
            )}
            {connectionInfo.limit_bytes && (
              <View style={styles.infoRow}>
                <Ionicons name="cellular-outline" size={16} color="#66bb6a" />
                <Text style={styles.infoText}>
                  Volume : {(parseInt(connectionInfo.limit_bytes) / (1024 * 1024 * 1024)).toFixed(1)} GB
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.btnNewTicket}
              onPress={() => setStatus('idle')}
            >
              <Text style={styles.btnNewTicketText}>Utiliser un autre ticket</Text>
            </TouchableOpacity>
          </View>
        )}

        {status !== 'connected' && (
          <>
            {/* Illustration */}
            <View style={[styles.illustrationCard, { backgroundColor: themeStyles.card, borderColor: themeStyles.border }]}>
              <View style={[styles.wifiCircle, { backgroundColor: theme === 'dark' ? '#0f172a' : '#e8f9ff' }]}>
                <Ionicons name="wifi-outline" size={64} color="#02c2fe" />
              </View>
              <Text style={[styles.illustrationTitle, { color: themeStyles.text }]}>Accéder à Internet</Text>
              <Text style={[styles.illustrationSub, { color: themeStyles.secondaryText }]}>
                Entre ton code ticket WiFi ci-dessous pour activer ta connexion.
              </Text>
            </View>

            {/* Champ ticket */}
            <View style={styles.ticketSection}>
              <Text style={[styles.fieldLabel, { color: themeStyles.text }]}>Code ticket WiFi</Text>

              <View style={[
                styles.ticketInput,
                { backgroundColor: themeStyles.input, borderColor: themeStyles.border },
                ticket.length > 0 && styles.ticketInputActive,
                status === 'error' && styles.ticketInputError,
              ]}>
                <Ionicons
                  name="ticket-outline"
                  size={22}
                  color={status === 'error' ? '#e53935' : ticket.length > 0 ? '#02c2fe' : '#8a9ba8'}
                  style={styles.ticketIcon}
                />
                <TextInput
                  style={[styles.ticketTextInput, { color: themeStyles.text }]}
                  placeholder="Ex: TICKET001"
                  placeholderTextColor={theme === 'dark' ? '#94a3b8' : '#b0bec5'}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  value={ticket}
                  onChangeText={v => { setTicket(v); setStatus('idle'); setErrorMsg(''); }}
                />
                {ticket.length > 0 && (
                  <TouchableOpacity onPress={() => { setTicket(''); setStatus('idle'); setErrorMsg(''); }}>
                    <Ionicons name="close-circle" size={20} color="#b0bec5" />
                  </TouchableOpacity>
                )}
              </View>

              {status === 'error' && errorMsg ? (
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle" size={14} color="#e53935" />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              <View style={[styles.infoBox, { backgroundColor: theme === 'dark' ? '#111827' : '#e8f9ff' }]}>
                <Ionicons name="information-circle-outline" size={16} color="#02c2fe" />
                <Text style={[styles.infoBoxText, { color: themeStyles.secondaryText }]}>
                  Le code ticket est fourni lors de l'achat. Il est à usage unique.
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.btnConnect, !isValid && styles.btnConnectDisabled]}
                onPress={handleConnect}
                activeOpacity={0.85}
                disabled={!isValid || loading}
              >
                <Ionicons name="flash-outline" size={22} color={isValid ? '#fff' : '#b0bec5'} style={styles.btnIcon} />
                <Text style={[styles.btnConnectText, !isValid && styles.btnConnectTextDisabled]}>
                  Se connecter
                </Text>
              </TouchableOpacity>
            </View>

            {/* Comment ça marche */}
            <View style={[styles.howItWorks, { backgroundColor: theme === 'dark' ? '#111827' : '#f7f8fa' }]}>
              <Text style={[styles.howTitle, { color: themeStyles.text }]}>Comment ça marche ?</Text>
              {[
                { icon: 'cart-outline', text: 'Achète un ticket WiFi auprès du revendeur ou en ligne' },
                { icon: 'ticket-outline', text: 'Entre le code ticket dans le champ ci-dessus' },
                { icon: 'flash-outline', text: "Clique sur Se connecter — OpenVPN s'ouvre automatiquement !" },
              ].map((item, i) => (
                <View key={i} style={styles.howStep}>
                  <View style={styles.howIconWrapper}>
                    <Ionicons name={item.icon as any} size={20} color="#02c2fe" />
                  </View>
                  <Text style={[styles.howText, { color: themeStyles.secondaryText }]}>{item.text}</Text>
                </View>
              ))}
            </View>
          </>
        )}

      </ScrollView>

      <LoadingOverlay visible={loading} />

      <Modal
        visible={isSettingsVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setIsSettingsVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: themeStyles.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: themeStyles.border }]}>
              <Text style={[styles.modalTitle, { color: themeStyles.text }]}>Paramètres</Text>
              <TouchableOpacity onPress={() => setIsSettingsVisible(false)}>
                <Ionicons name="close" size={24} color="#2e3b3c" />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalContent} showsVerticalScrollIndicator={false}>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Notifications</Text>
                <Text style={styles.settingDescription}>Activer ou désactiver les notifications de l'application.</Text>
              </View>
              <View style={styles.settingItem}>
                <Text style={[styles.settingLabel, { color: themeStyles.text }]}>{t('settingsTheme')}</Text>
                <Text style={[styles.settingDescription, { color: themeStyles.secondaryText }]}>{t('settingsThemeDescription')}</Text>
                <View style={styles.themeOptionsRow}>
                  {(['light', 'dark', 'system'] as const).map(option => (
                    <TouchableOpacity
                      key={option}
                      style={[styles.themeOption, mode === option && styles.themeOptionActive]}
                      onPress={() => setMode(option)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.themeOptionText, mode === option && styles.themeOptionTextActive]}>
                        {option === 'light' ? t('themeLight') : option === 'dark' ? t('themeDark') : t('themeSystem')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.settingItem}>
                <Text style={[styles.settingLabel, { color: themeStyles.text }]}>{t('settingsLanguage')}</Text>
                <Text style={[styles.settingDescription, { color: themeStyles.secondaryText }]}>{t('settingsLanguageDescription')}</Text>
                <View style={styles.themeOptionsRow}>
                  {(['fr', 'en', 'ar'] as const).map(code => (
                    <TouchableOpacity
                      key={code}
                      style={[
                        styles.languageButton,
                        { backgroundColor: themeStyles.input, borderColor: themeStyles.border },
                        language === code && styles.languageButtonActive,
                      ]}
                      onPress={() => setLanguage(code)}
                      activeOpacity={0.85}
                    >
                      <Text style={[styles.languageButtonText, language === code && styles.languageButtonTextActive]}>
                        {code === 'fr' ? t('langFr') : code === 'en' ? t('langEn') : t('langAr')}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>{t('settingsPayment')}</Text>
                <Text style={styles.settingDescription}>{t('settingsPaymentDescription')}</Text>
              </View>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>{t('settingsSecurity')}</Text>
                <Text style={styles.settingDescription}>{t('settingsSecurityDescription')}</Text>
              </View>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>{t('settingsSupport')}</Text>
                <Text style={styles.settingDescription}>{t('settingsSupportDescription')}</Text>
              </View>

              <TouchableOpacity
                style={styles.signOutButton}
                onPress={async () => {
                  await signOut();
                  setIsSettingsVisible(false);
                  router.replace('/');
                }}
                activeOpacity={0.85}
              >
                <Text style={styles.signOutButtonText}>{t('signOut')}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 54 : 20,
    paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#f0f1f2',
  },
  greeting: { fontSize: 13, color: '#8a9ba8', fontWeight: '500' },
  appName: { fontSize: 24, fontWeight: '900', color: '#2e3b3c', letterSpacing: 1 },
  appNameAccent: { color: '#02c2fe' },
  settingsButton: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 20 },
  illustrationCard: { alignItems: 'center', backgroundColor: '#f7fdff', borderRadius: 20, padding: 28, marginBottom: 24, borderWidth: 1.5, borderColor: '#e0f7ff' },
  wifiCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center', marginBottom: 16, borderWidth: 2, borderColor: '#02c2fe' },
  illustrationTitle: { fontSize: 20, fontWeight: '800', color: '#2e3b3c', marginBottom: 8 },
  illustrationSub: { fontSize: 14, color: '#8a9ba8', textAlign: 'center', lineHeight: 21 },
  ticketSection: { marginBottom: 24 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#2e3b3c', marginBottom: 10 },
  ticketInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f1f2', borderRadius: 14, paddingHorizontal: 16, height: 58, borderWidth: 2, borderColor: 'transparent' },
  ticketInputActive: { borderColor: '#02c2fe', backgroundColor: '#f7fdff' },
  ticketInputError: { borderColor: '#e53935', backgroundColor: '#fff5f5' },
  ticketIcon: { marginRight: 12 },
  ticketTextInput: { flex: 1, fontSize: 18, fontWeight: '700', color: '#2e3b3c', letterSpacing: 2 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  errorText: { fontSize: 12, color: '#e53935', fontWeight: '500' },
  infoBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: '#e8f9ff', borderRadius: 10, padding: 12, marginTop: 12, marginBottom: 20 },
  infoBoxText: { fontSize: 12, color: '#2e3b3c', flex: 1, lineHeight: 18 },
  btnConnect: { backgroundColor: '#02c2fe', borderRadius: 16, height: 58, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', shadowColor: '#02c2fe', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 16, elevation: 8 },
  btnConnectDisabled: { backgroundColor: '#f0f1f2', shadowOpacity: 0, elevation: 0 },
  btnConnectText: { color: '#ffffff', fontSize: 17, fontWeight: '800', letterSpacing: 0.5 },
  btnConnectTextDisabled: { color: '#b0bec5' },
  btnIcon: { marginRight: 10 },
  successCard: { alignItems: 'center', backgroundColor: '#f0fff4', borderRadius: 20, padding: 32, marginBottom: 24, borderWidth: 1.5, borderColor: '#66bb6a' },
  successTitle: { fontSize: 24, fontWeight: '800', color: '#2e3b3c', marginTop: 12, marginBottom: 8 },
  successSub: { fontSize: 14, color: '#8a9ba8', textAlign: 'center', marginBottom: 16, lineHeight: 21 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  infoText: { fontSize: 14, color: '#66bb6a', fontWeight: '600' },
  btnNewTicket: { backgroundColor: '#ffffff', borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, borderWidth: 1.5, borderColor: '#66bb6a', marginTop: 12 },
  btnNewTicketText: { fontSize: 14, fontWeight: '600', color: '#66bb6a' },
  howItWorks: { backgroundColor: '#f7f8fa', borderRadius: 16, padding: 20 },
  howTitle: { fontSize: 15, fontWeight: '800', color: '#2e3b3c', marginBottom: 16 },
  howStep: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 14 },
  howIconWrapper: { width: 38, height: 38, borderRadius: 10, backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center' },
  howText: { fontSize: 13, color: '#2e3b3c', flex: 1, lineHeight: 19 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.38)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 20, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, marginBottom: 16 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: '#2e3b3c' },
  modalContent: { paddingHorizontal: 24, paddingBottom: 32 },
  settingItem: { marginBottom: 20, borderBottomWidth: 1, borderBottomColor: '#f0f1f2', paddingBottom: 18 },
  settingLabel: { fontSize: 16, fontWeight: '800', color: '#2e3b3c', marginBottom: 8 },
  settingDescription: { fontSize: 13, color: '#8a9ba8', lineHeight: 20 },
  themeOptionsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  themeOption: { flex: 1, borderWidth: 1, borderColor: '#d0d7dd', borderRadius: 14, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f7f8fa' },
  themeOptionActive: { borderColor: '#02c2fe', backgroundColor: '#e8f9ff' },
  themeOptionText: { fontSize: 14, fontWeight: '700', color: '#2e3b3c' },
  themeOptionTextActive: { color: '#02c2fe' },
  languageButton: { flex: 1, borderWidth: 1, borderColor: '#d0d7dd', borderRadius: 14, paddingVertical: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f7f8fa' },
  languageButtonActive: { borderColor: '#02c2fe', backgroundColor: '#e8f9ff' },
  languageButtonText: { fontSize: 14, fontWeight: '700', color: '#2e3b3c' },
  languageButtonTextActive: { color: '#02c2fe' },
  signOutButton: { backgroundColor: '#ff5f6d', borderRadius: 16, paddingVertical: 14, alignItems: 'center', marginTop: 12 },
  signOutButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
});