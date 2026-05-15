import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar,
  Modal,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowLeft,
  Instagram,
  Youtube,
  MessageSquare,
  Chrome,
  Mail,
  Clock,
  Lightbulb,
  Plus,
  Search,
  X,
  Smartphone,
  Music,
  Tv,
  MessageCircle,
  Users,
  Briefcase,
  Gamepad2,
  Camera,
} from 'lucide-react-native';
import { Timestamp } from 'firebase/firestore';
import { auth } from '../firebaseConfig';
import { saveAppUsage, getTodayAppLogs, getDailyAverage } from '../services/databaseService';
import { AppLog } from '../types/database';

// Professional Color Palette
const COLORS = {
  deepBlue: '#1A237E',
  tealGreen: '#00897B',
  softRed: '#E53935',
  background: '#F8F9FA',
  white: '#FFFFFF',
  textMain: '#1C1C1E',
  textSub: '#636366',
  cardGradient: ['#5C6BC0', '#1A237E'] as const,
  insightGradient: ['#E0F2F1', '#F1F8E9'] as const,
  overlay: 'rgba(0,0,0,0.5)',
};

// ── Predefined popular apps with icons & brand colors ──
const POPULAR_APPS = [
  { name: 'Instagram', icon: Instagram, color: '#E91E63' },
  { name: 'YouTube', icon: Youtube, color: '#F44336' },
  { name: 'WhatsApp', icon: MessageSquare, color: '#4CAF50' },
  { name: 'Chrome', icon: Chrome, color: '#2196F3' },
  { name: 'Gmail', icon: Mail, color: '#FF5722' },
  { name: 'TikTok', icon: Music, color: '#000000' },
  { name: 'Netflix', icon: Tv, color: '#E50914' },
  { name: 'Snapchat', icon: Camera, color: '#FFFC00' },
  { name: 'Twitter / X', icon: MessageCircle, color: '#1DA1F2' },
  { name: 'Reddit', icon: Users, color: '#FF4500' },
  { name: 'Spotify', icon: Music, color: '#1DB954' },
  { name: 'Discord', icon: Gamepad2, color: '#5865F2' },
  { name: 'Telegram', icon: MessageCircle, color: '#0088CC' },
  { name: 'Facebook', icon: Users, color: '#1877F2' },
  { name: 'LinkedIn', icon: Briefcase, color: '#0A66C2' },
];

// Helper: get icon component & color for an app name
const getAppMeta = (appName: string) => {
  const found = POPULAR_APPS.find(
    (a) => a.name.toLowerCase() === appName.toLowerCase()
  );
  return {
    Icon: found?.icon || Smartphone,
    color: found?.color || COLORS.tealGreen,
  };
};

// Helper: format minutes to "Xh Ym"
const formatMinutes = (totalMinutes: number): string => {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
};

export default function TimeTrackingScreen() {
  const router = useRouter();

  // ── State ──
  const [logs, setLogs] = useState<AppLog[]>([]);
  const [dailyAvg, setDailyAvg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // ── Computed values ──
  const totalMinutesToday = logs.reduce((sum, log) => sum + (log.timeSpent || 0), 0);

  // ── Fetch data on mount ──
  const fetchData = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      setLoading(false);
      return;
    }
    try {
      const [todayLogs, avg] = await Promise.all([
        getTodayAppLogs(uid),
        getDailyAverage(uid),
      ]);
      setLogs(todayLogs);
      setDailyAvg(avg);
    } catch (error) {
      console.error('[TimeTracking] Fetch error:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Filtered app list for modal search ──
  const filteredApps = POPULAR_APPS.filter((app) =>
    app.name.toLowerCase().includes(searchText.toLowerCase())
  );

  // ── Save handler ──
  const handleSave = async () => {
    // Auth Guard
    if (!auth.currentUser) {
      console.error('User not authenticated');
      Alert.alert('Error', 'User not authenticated. Please log in.');
      return;
    }

    if (!selectedApp) {
      Alert.alert('Select an App', 'Please pick an app from the list.');
      return;
    }

    const uid = auth.currentUser.uid;
    const DEFAULT_BLOCK = 15;

    // DEBUG: Exact object being sent to Firestore
    const payload = {
      userId: uid,
      appName: selectedApp,
      timeSpent: DEFAULT_BLOCK,
    };
    console.log('[TimeTracking] Attempting to save payload:', payload);

    setSaving(true);
    try {
      await saveAppUsage(payload);

      // Reset & close
      setSelectedApp(null);
      setSearchText('');
      setModalVisible(false);

      // Refresh data immediately
      await fetchData();
    } catch (error: any) {
      console.error('[TimeTracking] Save error:', error);
      // Emergency Permissions Alert: Show exact Firebase error code
      const errorCode = error?.code || 'unknown-error';
      Alert.alert(
        'Permission Error',
        `Firebase Error Code: ${errorCode}\n\nPlease check your Firestore Security Rules for the 'app_usage' collection.`
      );
    } finally {
      setSaving(false);
    }
  };

  // ── Render an app log entry ──
  const renderLogItem = ({ item }: { item: AppLog }) => {
    const { Icon, color } = getAppMeta(item.appName);
    return (
      <View style={styles.appItem}>
        <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
          <Icon size={24} color={color} />
        </View>
        <View style={styles.appInfo}>
          <Text style={styles.appName}>{item.appName}</Text>
          <Text style={styles.appTimeSub}>{formatMinutes(item.timeSpent)}</Text>
        </View>
        <View style={styles.appAction}>
          <Text style={[styles.appTimeHighlight, { color }]}>
            {formatMinutes(item.timeSpent)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.background, zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <ArrowLeft size={24} color={COLORS.textMain} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Time Tracking</Text>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Total Time Card ── */}
        <LinearGradient
          colors={COLORS.cardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.mainCard}
        >
          <View style={styles.cardRow}>
            <Clock size={20} color={COLORS.white} />
            <Text style={styles.cardLabel}>Total Screen Time Today</Text>
          </View>
          <Text style={styles.totalTimeText}>
            {loading ? '...' : formatMinutes(totalMinutesToday)}
          </Text>
          <View style={styles.statsRow}>
            <View style={[styles.pill, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <Text style={styles.pillText}>
                Daily Avg: {loading ? '...' : formatMinutes(dailyAvg)}
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: 'rgba(255,255,255,0.15)' }]}>
              <Text style={styles.pillText}>
                {logs.length} {logs.length === 1 ? 'app' : 'apps'} logged
              </Text>
            </View>
          </View>
        </LinearGradient>

        {/* ── App Breakdown Section ── */}
        <Text style={styles.sectionTitle}>App Breakdown</Text>

        {loading ? (
          <View style={styles.emptyState}>
            <ActivityIndicator color={COLORS.tealGreen} size="large" />
          </View>
        ) : logs.length === 0 ? (
          <View style={styles.emptyState}>
            <Smartphone size={48} color={COLORS.textSub} />
            <Text style={styles.emptyTitle}>No Apps Logged Yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap the + button to manually log your app usage
            </Text>
          </View>
        ) : (
          <View style={styles.appList}>
            {logs.map((log) => (
              <View key={log.id || `${log.appName}-${log.timeSpent}-${Math.random()}`}>
                {renderLogItem({ item: log })}
              </View>
            ))}
          </View>
        )}

        {/* ── Insights Card ── */}
        <LinearGradient colors={COLORS.insightGradient} style={styles.insightCard}>
          <View style={styles.cardRow}>
            <Lightbulb size={20} color={COLORS.tealGreen} />
            <Text style={[styles.sectionTitle, { marginBottom: 0, marginLeft: 8 }]}>
              Gentle Insight
            </Text>
          </View>
          <Text style={styles.insightText}>
            {totalMinutesToday > 180 ? (
              <>
                You've logged{' '}
                <Text style={{ color: COLORS.softRed, fontWeight: '700' }}>
                  {formatMinutes(totalMinutesToday)}
                </Text>{' '}
                today. Consider swapping 30 minutes for a Focus Session!
              </>
            ) : totalMinutesToday > 0 ? (
              <>
                You've logged{' '}
                <Text style={{ color: COLORS.tealGreen, fontWeight: '700' }}>
                  {formatMinutes(totalMinutesToday)}
                </Text>{' '}
                — great awareness! Keep tracking to spot patterns.
              </>
            ) : (
              'Start logging your app usage to get personalized insights.'
            )}
          </Text>
        </LinearGradient>

        {/* Bottom spacer */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* ── FAB ── */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.8}
      >
        <Plus size={28} color={COLORS.white} />
      </TouchableOpacity>

      {/* ── Add App Modal ── */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Apps </Text>
              <TouchableOpacity
                onPress={() => {
                  setModalVisible(false);
                  setSelectedApp(null);
                  setSearchText('');
                }}
                activeOpacity={0.7}
              >
                <X size={24} color={COLORS.textSub} />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <Search size={18} color={COLORS.textSub} />
              <TextInput
                style={styles.searchInput}
                placeholder="Find App..."
                placeholderTextColor={COLORS.textSub}
                value={searchText}
                onChangeText={setSearchText}
              />
            </View>

            {/* App Selection List */}
            <FlatList
              data={filteredApps}
              keyExtractor={(item) => item.name}
              style={styles.appSelectList}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const AppIcon = item.icon;
                const isSelected = selectedApp === item.name;
                return (
                  <TouchableOpacity
                    style={[
                      styles.appSelectItem,
                      isSelected && styles.appSelectItemActive,
                    ]}
                    onPress={() => setSelectedApp(item.name)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.appSelectIcon,
                        { backgroundColor: `${item.color}15` },
                      ]}
                    >
                      <AppIcon size={20} color={item.color} />
                    </View>
                    <Text
                      style={[
                        styles.appSelectName,
                        isSelected && { color: COLORS.tealGreen, fontWeight: '700' },
                      ]}
                    >
                      {item.name}
                    </Text>
                    {isSelected && (
                      <View style={styles.selectedDot} />
                    )}
                  </TouchableOpacity>
                );
              }}
            />


            {/* Save Button */}
            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveButtonText}>Save Entry</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.deepBlue,
  },

  // ── Main Card ──
  mainCard: {
    borderRadius: 28,
    padding: 24,
    marginBottom: 28,
    shadowColor: COLORS.deepBlue,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 8,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardLabel: {
    color: COLORS.white,
    opacity: 0.9,
    fontSize: 14,
    marginLeft: 8,
  },
  totalTimeText: {
    color: COLORS.white,
    fontSize: 48,
    fontWeight: '800',
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  pillText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600',
  },

  // ── Section ──
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textMain,
    marginBottom: 16,
  },

  // ── App List ──
  appList: {
    gap: 12,
  },
  appItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 16,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 2,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appInfo: {
    flex: 1,
    marginLeft: 16,
  },
  appName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  appTimeSub: {
    fontSize: 14,
    color: COLORS.textSub,
    marginTop: 2,
  },
  appAction: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: 8,
  },
  appTimeHighlight: {
    fontSize: 18,
    fontWeight: '800',
  },

  // ── Empty State ──
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textMain,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSub,
    textAlign: 'center',
    paddingHorizontal: 40,
  },

  // ── Insight Card ──
  insightCard: {
    marginTop: 24,
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E0F2F1',
  },
  insightText: {
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.textMain,
    marginTop: 10,
  },

  // ── FAB ──
  fab: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.tealGreen,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.tealGreen,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
    zIndex: 20,
  },

  // ── Modal ──
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.deepBlue,
  },

  // ── Search ──
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    marginBottom: 16,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textMain,
  },

  // ── App Select List ──
  appSelectList: {
    maxHeight: 220,
    marginBottom: 20,
  },
  appSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginBottom: 4,
  },
  appSelectItemActive: {
    backgroundColor: `${COLORS.tealGreen}12`,
  },
  appSelectIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appSelectName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.textMain,
  },
  selectedDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.tealGreen,
  },

  // ── Time Picker ──
  timeLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textMain,
    marginBottom: 12,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 12,
  },
  timeInputGroup: {
    alignItems: 'center',
    gap: 4,
  },
  timeInput: {
    width: 80,
    height: 56,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    textAlign: 'center',
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.deepBlue,
  },
  timeUnit: {
    fontSize: 13,
    color: COLORS.textSub,
    fontWeight: '600',
  },
  timeSeparator: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textSub,
    marginBottom: 16,
  },

  // ── Session Info Label ──
  sessionLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${COLORS.tealGreen}10`,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 20,
    gap: 8,
  },
  sessionLabel: {
    fontSize: 14,
    color: COLORS.tealGreen,
    fontWeight: '600',
  },

  // ── Save Button ──
  saveButton: {
    backgroundColor: COLORS.tealGreen,
    borderRadius: 24,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: COLORS.tealGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 6,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
  },
});
