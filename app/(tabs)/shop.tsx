// app/(tabs)/shop.tsx
import LoadingOverlay from '@/components/LoadingOverlay';
import { Colors } from '@/constants/theme';
import { useTheme } from '@/context/ThemeContext';
import { useMyTickets } from '@/hooks/useMyTickets';
import { useCreatePayment, useTicketCategories } from '@/hooks/useShop';
import { TicketCategory, WifiTicket } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import {
  Alert, Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

WebBrowser.maybeCompleteAuthSession();

// ── Carte forfait ──────────────────────────────────────────────
function CategoryCard({
  category,
  onPress,
}: {
  category: TicketCategory;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const themeStyles = {
    background: Colors[theme].background,
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    input: Colors[theme].input,
    border: Colors[theme].border,
    card: Colors[theme].card,
  };
  const icons: Record<string, string> = {
    '1 Heure': 'flash-outline',
    '3 Heures': 'time-outline',
    '1 Journée': 'sunny-outline',
    '1 Semaine': 'calendar-outline',
  };
  const colors: Record<string, string> = {
    '1 Heure': '#02c2fe',
    '3 Heures': '#ff9800',
    '1 Journée': '#66bb6a',
    '1 Semaine': '#9c27b0',
  };
  const icon = icons[category.name] || 'wifi-outline';
  const color = colors[category.name] || '#02c2fe';

  return (
    <TouchableOpacity style={[styles.categoryCard, { backgroundColor: themeStyles.card, borderColor: color + '40' }]} onPress={onPress} activeOpacity={0.85}>
      <View style={[styles.categoryIconWrapper, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon as any} size={28} color={color} />
      </View>
      <View style={styles.categoryInfo}>
        <Text style={[styles.categoryName, { color: themeStyles.text }]}>{category.name}</Text>
        <View style={styles.categoryMeta}>
          {category.data_limit && (
            <View style={[styles.metaBadge, { backgroundColor: themeStyles.input }]}> 
              <Ionicons name="server-outline" size={11} color={themeStyles.secondaryText} />
              <Text style={[styles.metaText, { color: themeStyles.secondaryText }]}>{category.data_limit}</Text>
            </View>
          )}
          {category.speed && (
            <View style={styles.metaBadge}>
              <Ionicons name="speedometer-outline" size={11} color="#8a9ba8" />
              <Text style={styles.metaText}>{category.speed}</Text>
            </View>
          )}
          <View style={styles.metaBadge}>
            <Ionicons name="time-outline" size={11} color="#8a9ba8" />
            <Text style={styles.metaText}>{category.duration}</Text>
          </View>
        </View>
      </View>
      <View style={[styles.categoryPrice, { backgroundColor: color }]}>
        <Text style={styles.categoryPriceText}>{category.price}</Text>
        <Text style={styles.categoryPriceCurrency}>FCFA</Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Carte ticket acheté ────────────────────────────────────────
function TicketCard({ ticket }: { ticket: WifiTicket }) {
  const [copied, setCopied] = useState(false);
  const cat = ticket.ticket_categories;

  const handleCopy = async () => {
    await Clipboard.setStringAsync(ticket.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const msg = `🌐 Mon ticket WiFi NIIMA'TA\n\nCode : ${ticket.code}\nForfait : ${cat?.name || ''}\nDurée : ${cat?.duration || ''}\n\nConnecte-toi au WiFi NIIMATA-WiFi et entre ce code dans l'app.`;
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync('', {
        dialogTitle: "Partager le ticket WiFi",
        UTI: 'public.text',
      });
    } else {
      await Clipboard.setStringAsync(msg);
      Alert.alert('Copié !', 'Le ticket a été copié dans le presse-papiers.');
    }
  };

  const { theme } = useTheme();
  const themeStyles = {
    background: Colors[theme].background,
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    card: Colors[theme].card,
    border: Colors[theme].border,
  };
  const isExpired = ticket.expires_at ? new Date(ticket.expires_at) < new Date() : false;

  return (
    <View style={[styles.ticketCard, { backgroundColor: themeStyles.card, borderColor: themeStyles.border }, isExpired && styles.ticketCardExpired]}>
      {/* Header ticket */}
      <View style={styles.ticketHeader}>
        <View style={styles.ticketHeaderLeft}>
          <View style={[styles.ticketDot, isExpired && styles.ticketDotExpired]} />
          <Text style={[styles.ticketName, { color: themeStyles.text }]}>{cat?.name || 'Ticket WiFi'}</Text>
        </View>
        <Text style={[styles.ticketStatus, isExpired && styles.ticketStatusExpired]}>
          {isExpired ? 'Expiré' : 'Actif'}
        </Text>
      </View>

      {/* Tiret pointillé */}
      <View style={styles.ticketDivider}>
        {Array.from({ length: 20 }).map((_, i) => (
          <View key={i} style={styles.ticketDividerDot} />
        ))}
      </View>

      {/* Code ticket */}
      <View style={styles.ticketCodeSection}>
        <Text style={styles.ticketCodeLabel}>Code d'accès</Text>
        <Text style={styles.ticketCode}>{ticket.code}</Text>
      </View>

      {/* Infos */}
      <View style={styles.ticketInfoGrid}>
        {cat?.duration && (
          <View style={styles.ticketInfoItem}>
            <Ionicons name="time-outline" size={14} color="#8a9ba8" />
            <Text style={styles.ticketInfoLabel}>Durée</Text>
            <Text style={styles.ticketInfoValue}>{cat.duration}</Text>
          </View>
        )}
        {cat?.data_limit && (
          <View style={[styles.ticketInfoItem, { backgroundColor: themeStyles.card }]}> 
            <Ionicons name="server-outline" size={14} color={themeStyles.secondaryText} />
            <Text style={[styles.ticketInfoLabel, { color: themeStyles.secondaryText }]}>Data</Text>
            <Text style={[styles.ticketInfoValue, { color: themeStyles.text }]}>{cat.data_limit}</Text>
          </View>
        )}
        {cat?.price && (
          <View style={[styles.ticketInfoItem, { backgroundColor: themeStyles.card }]}> 
            <Ionicons name="cash-outline" size={14} color={themeStyles.secondaryText} />
            <Text style={[styles.ticketInfoLabel, { color: themeStyles.secondaryText }]}>Prix payé</Text>
            <Text style={[styles.ticketInfoValue, { color: themeStyles.text }]}>{cat.price} FCFA</Text>
          </View>
        )}
        {ticket.sold_at && (
          <View style={styles.ticketInfoItem}>
            <Ionicons name="calendar-outline" size={14} color="#8a9ba8" />
            <Text style={styles.ticketInfoLabel}>Acheté le</Text>
            <Text style={styles.ticketInfoValue}>
              {new Date(ticket.sold_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
            </Text>
          </View>
        )}
      </View>

      {/* Actions */}
      {!isExpired && (
        <View style={styles.ticketActions}>
          <TouchableOpacity style={styles.ticketActionBtn} onPress={handleCopy} activeOpacity={0.85}>
            <Ionicons name={copied ? 'checkmark-circle' : 'copy-outline'} size={16} color={copied ? '#66bb6a' : '#02c2fe'} />
            <Text style={[styles.ticketActionText, copied && { color: '#66bb6a' }]}>
              {copied ? 'Copié !' : 'Copier'}
            </Text>
          </TouchableOpacity>
          <View style={styles.ticketActionDivider} />
          <TouchableOpacity style={styles.ticketActionBtn} onPress={handleShare} activeOpacity={0.85}>
            <Ionicons name="share-outline" size={16} color="#02c2fe" />
            <Text style={styles.ticketActionText}>Partager</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ── Modal confirmation achat ───────────────────────────────────
function ConfirmModal({
  visible,
  category,
  phone,
  setPhone,
  onConfirm,
  onCancel,
  loading,
}: {
  visible: boolean;
  category: TicketCategory | null;
  phone: string;
  setPhone: (v: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) {
  if (!category) return null;
  const { theme } = useTheme();
  const themeStyles = {
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    card: Colors[theme].card,
    border: Colors[theme].border,
    input: Colors[theme].input,
    tint: Colors[theme].tint,
  };
  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={modalStyles.overlay}>
        <View style={[modalStyles.container, { backgroundColor: themeStyles.card, borderColor: themeStyles.border }]}> 
          <View style={modalStyles.handle} />
          <Text style={[modalStyles.title, { color: themeStyles.text }]}>Confirmer l'achat</Text>

          <View style={[modalStyles.orderSummary, { backgroundColor: themeStyles.input, borderColor: themeStyles.border }]}> 
            <View style={modalStyles.orderRow}>
              <Text style={[modalStyles.orderLabel, { color: themeStyles.secondaryText }]}>Forfait</Text>
              <Text style={[modalStyles.orderValue, { color: themeStyles.text }]}>{category.name}</Text>
            </View>
            <View style={modalStyles.orderRow}>
              <Text style={modalStyles.orderLabel}>Durée</Text>
              <Text style={modalStyles.orderValue}>{category.duration}</Text>
            </View>
            {category.data_limit && (
              <View style={modalStyles.orderRow}>
                <Text style={modalStyles.orderLabel}>Data</Text>
                <Text style={modalStyles.orderValue}>{category.data_limit}</Text>
              </View>
            )}
            <View style={[modalStyles.orderRow, modalStyles.orderRowTotal]}>
              <Text style={modalStyles.orderLabelTotal}>Total</Text>
              <Text style={modalStyles.orderValueTotal}>{category.price} FCFA</Text>
            </View>
          </View>

          <View style={modalStyles.phoneSection}>
            <Text style={modalStyles.phoneLabel}>Numéro Mobile Money (optionnel)</Text>
            <View style={modalStyles.phoneInput}>
              <Ionicons name="phone-portrait-outline" size={18} color="#8a9ba8" style={{ marginRight: 10 }} />
              <TextInput
                style={modalStyles.phoneTextInput}
                placeholder="+227 XX XX XX XX"
                placeholderTextColor="#b0bec5"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
              />
            </View>
          </View>

          <TouchableOpacity style={modalStyles.btnConfirm} onPress={onConfirm} activeOpacity={0.85} disabled={loading}>
            <Ionicons name="card-outline" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={modalStyles.btnConfirmText}>Payer {category.price} FCFA</Text>
          </TouchableOpacity>

          <TouchableOpacity style={modalStyles.btnCancel} onPress={onCancel} activeOpacity={0.85}>
            <Text style={modalStyles.btnCancelText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ── Écran principal ────────────────────────────────────────────
type Tab = 'buy' | 'my_tickets';

export default function ShopScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('buy');
  const [selectedCategory, setSelectedCategory] = useState<TicketCategory | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [phone, setPhone] = useState('');
  const { theme } = useTheme();
  const themeStyles = {
    background: Colors[theme].background,
    text: Colors[theme].text,
    secondaryText: Colors[theme].textSecondary,
    input: Colors[theme].input,
    border: Colors[theme].border,
    card: Colors[theme].card,
  };

  const { categories, loading: catLoading, error: catError, refetch } = useTicketCategories();
  const { createPayment, loading: payLoading } = useCreatePayment();
  const { tickets, loading: ticketsLoading, refetch: refetchTickets } = useMyTickets();

  const isLoading = catLoading || payLoading || ticketsLoading;

  const handleBuy = (category: TicketCategory) => {
    setSelectedCategory(category);
    setShowConfirm(true);
  };

  const handleConfirmPayment = async () => {
    if (!selectedCategory) return;
    setShowConfirm(false);

    const result = await createPayment(selectedCategory.id, phone || undefined);

    if (!result) return;

    // Ouvre la page de paiement iPay Money dans le navigateur
    const browserResult = await WebBrowser.openBrowserAsync(result.payment_url, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FULL_SCREEN,
    });

    // Quand l'user revient dans l'app, rafraîchit les tickets
    if (browserResult.type === 'dismiss' || browserResult.type === 'cancel') {
      setTimeout(() => {
        refetchTickets();
        setActiveTab('my_tickets');
      }, 1500);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: themeStyles.background }]}> 
      <StatusBar barStyle={theme === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={themeStyles.background} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: themeStyles.border }]}> 
        <View>
          <Text style={[styles.greeting, { color: themeStyles.secondaryText }]}>Boutique WiFi</Text>
          <Text style={[styles.appName, { color: themeStyles.text }]}>NIIMA<Text style={styles.appNameAccent}>'TA</Text></Text>
        </View>
        <View style={styles.headerIcon}>
          <Ionicons name="storefront-outline" size={26} color="#02c2fe" />
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabBar, { backgroundColor: themeStyles.card, borderColor: themeStyles.border }]}> 
        <TouchableOpacity
          style={[styles.tabBtn, { backgroundColor: themeStyles.input }, activeTab === 'buy' && { backgroundColor: themeStyles.card }]}
          onPress={() => setActiveTab('buy')}
        >
          <Ionicons name="cart-outline" size={18} color={activeTab === 'buy' ? Colors[theme].tint : themeStyles.secondaryText} />
          <Text style={[styles.tabBtnText, { color: themeStyles.secondaryText }, activeTab === 'buy' && { color: Colors[theme].tint } ]}>Acheter</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tabBtn, { backgroundColor: themeStyles.input }, activeTab === 'my_tickets' && { backgroundColor: themeStyles.card }]}
          onPress={() => { setActiveTab('my_tickets'); refetchTickets(); }}
        >
          <Ionicons name="ticket-outline" size={18} color={activeTab === 'my_tickets' ? Colors[theme].tint : themeStyles.secondaryText} />
          <Text style={[styles.tabBtnText, { color: themeStyles.secondaryText }, activeTab === 'my_tickets' && { color: Colors[theme].tint } ]}>Mes tickets</Text>
          {tickets.length > 0 && (
            <View style={[styles.tabBadge, { backgroundColor: Colors[theme].tint }]}> 
              <Text style={styles.tabBadgeText}>{tickets.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { backgroundColor: themeStyles.background }]} showsVerticalScrollIndicator={false}>

        {/* ── TAB ACHETER ── */}
        {activeTab === 'buy' && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: themeStyles.text }]}>Choisir un forfait</Text>
              <Text style={[styles.sectionSub, { color: themeStyles.secondaryText }]}>Paiement sécurisé via iPay Money</Text>
            </View>

            {catError ? (
              <View style={[styles.errorBox, { backgroundColor: theme === 'dark' ? '#2a2c2d' : '#fff0f0' }]}>
                <Ionicons name="alert-circle-outline" size={20} color="#e53935" />
                <Text style={[styles.errorText, { color: theme === 'dark' ? '#ffd4d6' : '#e53935' }]}>{catError}</Text>
                <TouchableOpacity onPress={refetch} style={styles.retryBtn}>
                  <Text style={styles.retryText}>Réessayer</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {categories.map(cat => (
                  <CategoryCard key={cat.id} category={cat} onPress={() => handleBuy(cat)} />
                ))}

                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentInfoTitle}>💳 Moyens de paiement acceptés</Text>
                  <View style={styles.paymentMethods}>
                    {['Orange Money', 'Moov Money', 'Airtel Money', 'Carte bancaire'].map(m => (
                      <View key={m} style={styles.paymentMethodBadge}>
                        <Text style={styles.paymentMethodText}>{m}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </>
            )}
          </>
        )}

        {/* ── TAB MES TICKETS ── */}
        {activeTab === 'my_tickets' && (
          <>
            {tickets.length === 0 ? (
              <View style={styles.emptyState}>
                <View style={styles.emptyIconWrapper}>
                  <Ionicons name="ticket-outline" size={56} color="#02c2fe" />
                </View>
                <Text style={styles.emptyTitle}>Aucun ticket pour le moment</Text>
                <Text style={styles.emptySub}>
                  Tes tickets WiFi achetés apparaîtront ici immédiatement après le paiement.
                </Text>
                <TouchableOpacity style={styles.emptyBtn} onPress={() => setActiveTab('buy')}>
                  <Ionicons name="cart-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
                  <Text style={styles.emptyBtnText}>Acheter un ticket</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Mes tickets WiFi</Text>
                  <Text style={styles.sectionSub}>{tickets.length} ticket{tickets.length > 1 ? 's' : ''} disponible{tickets.length > 1 ? 's' : ''}</Text>
                </View>
                {tickets.map(ticket => (
                  <TicketCard key={ticket.id} ticket={ticket} />
                ))}
              </>
            )}
          </>
        )}

      </ScrollView>

      {/* Modal confirmation */}
      <ConfirmModal
        visible={showConfirm}
        category={selectedCategory}
        phone={phone}
        setPhone={setPhone}
        onConfirm={handleConfirmPayment}
        onCancel={() => setShowConfirm(false)}
        loading={payLoading}
      />

      <LoadingOverlay visible={isLoading} />
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────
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
  headerIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center' },
  tabBar: { flexDirection: 'row', paddingHorizontal: 24, paddingVertical: 12, gap: 12, borderWidth: 1, borderRadius: 18 },
  tabBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 10, borderRadius: 12,
  },
  tabBtnActive: {},
  tabBtnText: { fontSize: 14, fontWeight: '600' },
  tabBtnTextActive: {},
  tabBadge: { backgroundColor: '#02c2fe', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 },
  tabBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  scrollContent: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 40 },
  sectionHeader: { marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#2e3b3c' },
  sectionSub: { fontSize: 13, color: '#8a9ba8', marginTop: 2 },
  categoryCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffffff',
    borderRadius: 16, padding: 16, marginBottom: 12,
    borderWidth: 1.5, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
  },
  categoryIconWrapper: { width: 52, height: 52, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  categoryInfo: { flex: 1 },
  categoryName: { fontSize: 16, fontWeight: '700', color: '#2e3b3c', marginBottom: 6 },
  categoryMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#f0f1f2', paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  metaText: { fontSize: 10, color: '#8a9ba8', fontWeight: '500' },
  categoryPrice: { alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, minWidth: 72 },
  categoryPriceText: { color: '#fff', fontSize: 17, fontWeight: '900' },
  categoryPriceCurrency: { color: 'rgba(255,255,255,0.8)', fontSize: 10, fontWeight: '600' },
  paymentInfo: { backgroundColor: '#f7f8fa', borderRadius: 16, padding: 16, marginTop: 8 },
  paymentInfoTitle: { fontSize: 13, fontWeight: '700', color: '#2e3b3c', marginBottom: 12 },
  paymentMethods: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  paymentMethodBadge: { backgroundColor: '#ffffff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: '#e0e0e0' },
  paymentMethodText: { fontSize: 12, fontWeight: '600', color: '#2e3b3c' },
  errorBox: { alignItems: 'center', gap: 8, padding: 20, backgroundColor: '#fff0f0', borderRadius: 14 },
  errorText: { fontSize: 13, color: '#e53935', textAlign: 'center' },
  retryBtn: { backgroundColor: '#e53935', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  retryText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingTop: 40, gap: 12 },
  emptyIconWrapper: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#e8f9ff', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#02c2fe' },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#2e3b3c', textAlign: 'center' },
  emptySub: { fontSize: 14, color: '#8a9ba8', textAlign: 'center', lineHeight: 21, paddingHorizontal: 20 },
  emptyBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#02c2fe', borderRadius: 14, paddingHorizontal: 24, paddingVertical: 14, marginTop: 8, shadowColor: '#02c2fe', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6 },
  emptyBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  ticketCard: { backgroundColor: '#ffffff', borderRadius: 20, marginBottom: 16, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 5, borderWidth: 1, borderColor: '#f0f1f2' },
  ticketCardExpired: { opacity: 0.6 },
  ticketHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingBottom: 12, backgroundColor: '#02c2fe' },
  ticketHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ticketDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4dff91' },
  ticketDotExpired: { backgroundColor: '#ffcccc' },
  ticketName: { fontSize: 16, fontWeight: '700', color: '#ffffff' },
  ticketStatus: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  ticketStatusExpired: { backgroundColor: 'rgba(255,100,100,0.3)' },
  ticketDivider: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 8, backgroundColor: '#f7fdff', overflow: 'hidden' },
  ticketDividerDot: { flex: 1, height: 1, backgroundColor: '#c8e6ff', marginHorizontal: 1 },
  ticketCodeSection: { paddingHorizontal: 20, paddingVertical: 16, alignItems: 'center', backgroundColor: '#f7fdff' },
  ticketCodeLabel: { fontSize: 11, fontWeight: '600', color: '#8a9ba8', letterSpacing: 1, marginBottom: 6 },
  ticketCode: { fontSize: 28, fontWeight: '900', color: '#2e3b3c', letterSpacing: 4 },
  ticketInfoGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  ticketInfoItem: { flex: 1, minWidth: '45%', alignItems: 'center', backgroundColor: '#f7f8fa', borderRadius: 10, padding: 10, gap: 3 },
  ticketInfoLabel: { fontSize: 10, color: '#8a9ba8', fontWeight: '600' },
  ticketInfoValue: { fontSize: 13, fontWeight: '700', color: '#2e3b3c' },
  ticketActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f0f1f2' },
  ticketActionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 14 },
  ticketActionText: { fontSize: 14, fontWeight: '600', color: '#02c2fe' },
  ticketActionDivider: { width: 1, backgroundColor: '#f0f1f2', marginVertical: 10 },
});

const modalStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  container: { backgroundColor: '#ffffff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, paddingBottom: 36 },
  handle: { width: 40, height: 4, backgroundColor: '#e0e0e0', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  title: { fontSize: 20, fontWeight: '800', color: '#2e3b3c', marginBottom: 20, textAlign: 'center' },
  orderSummary: { backgroundColor: '#f7f8fa', borderRadius: 14, padding: 16, marginBottom: 20 },
  orderRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  orderRowTotal: { borderTopWidth: 1, borderTopColor: '#e0e0e0', marginTop: 6, paddingTop: 12 },
  orderLabel: { fontSize: 14, color: '#8a9ba8' },
  orderValue: { fontSize: 14, fontWeight: '600', color: '#2e3b3c' },
  orderLabelTotal: { fontSize: 15, fontWeight: '700', color: '#2e3b3c' },
  orderValueTotal: { fontSize: 18, fontWeight: '900', color: '#02c2fe' },
  phoneSection: { marginBottom: 20 },
  phoneLabel: { fontSize: 12, fontWeight: '600', color: '#2e3b3c', marginBottom: 8 },
  phoneInput: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f0f1f2', borderRadius: 12, paddingHorizontal: 14, height: 50 },
  phoneTextInput: { flex: 1, fontSize: 15, color: '#2e3b3c' },
  btnConfirm: { backgroundColor: '#02c2fe', borderRadius: 14, height: 54, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', shadowColor: '#02c2fe', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 6, marginBottom: 12 },
  btnConfirmText: { color: '#ffffff', fontSize: 16, fontWeight: '700' },
  btnCancel: { backgroundColor: '#f0f1f2', borderRadius: 14, height: 50, justifyContent: 'center', alignItems: 'center' },
  btnCancelText: { color: '#2e3b3c', fontSize: 15, fontWeight: '600' },
});
