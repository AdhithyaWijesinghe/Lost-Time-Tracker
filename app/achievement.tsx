import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, StatusBar, Modal, ActivityIndicator } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { globalStyles } from '../constants/globalStyles';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  FadeInUp,
  withSequence,
  withSpring,
  runOnJS
} from "react-native-reanimated";
import { ArrowLeft, Award, Target, Zap, Star, Trophy, Flame, CheckCircle2, AlertCircle } from "lucide-react-native";
import { useUserStats } from '../hooks/useUserStats';
import { db, auth } from '../firebaseConfig';
import { collection, query, where, onSnapshot, orderBy, Timestamp, doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { differenceInCalendarDays, format } from 'date-fns';

const { width, height } = Dimensions.get("window");

type GradientColors = readonly [string, string, ...string[]];

const badgeTemplates = [
  { id: 'week_warrior', name: "7-Day Warrior", description: "7-day streak", icon: Flame, colors: ["#FF6B6B", "#FF8E53"] as GradientColors },
  { id: 'focus_pro', name: "Focus Master", description: "50 focus sessions", icon: Target, colors: ["#4ECDC4", "#44A08D"] as GradientColors },
  { id: 'focus_newbie', name: "Early Bird", description: "10 morning sessions", icon: Star, colors: ["#FFD93D", "#FFA500"] as GradientColors },
  { id: 'calm_seeker', name: "Calm Seeker", description: "20 calm activities", icon: Award, colors: ["#A8C7FA", "#C4B5FD"] as GradientColors },
  { id: 'month_master', name: "Month Champion", description: "30-day streak", icon: Trophy, colors: ["#FFD700", "#FFA500"] as GradientColors },
  { id: 'zen_master', name: "Zen Master", description: "100 meditations", icon: Zap, colors: ["#B2EBF2", "#80DEEA"] as GradientColors },
];

export default function GamificationScreen() {
  const router = useRouter();
  const { stats, loading: loadingStats, error: statsError } = useUserStats();
  const xpProgress = useSharedValue(0);
  
  // Real-time states
  const [activities, setActivities] = useState<any[]>([]);
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [calculatedStreak, setCalculatedStreak] = useState(0);
  const [newlyUnlockedBadge, setNewlyUnlockedBadge] = useState<any>(null);

  // Defaulting values for empty states (New Users)
  const currentXP = stats?.xp || 0;
  const level = stats?.level || 1;
  const xpInCurrentLevel = currentXP % 1000;
  const streak = stats?.streak || 0;
  const unlockedBadgeIds = stats?.badges || [];

  // Reanimated values for notifications
  const notificationY = useSharedValue(-100);
  const notificationOpacity = useSharedValue(0);

  useEffect(() => {
    const progress = xpInCurrentLevel / 1000;
    xpProgress.value = withDelay(300, withTiming(progress, { duration: 1000 }));
  }, [currentXP]);

  // Set up activities listener — uses simple userId filter only (no composite index needed)
  // Sorting is done client-side to avoid any Firestore index dependency
  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
        setLoadingActivities(false);
        return;
    }

    const q = query(
      collection(db, "activities"),
      where("userId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      try {
        if (snapshot.empty) {
          // Empty state: brand-new user with no activities
          setActivities([]);
          setCalculatedStreak(0);
          setLoadingActivities(false);
          return;
        }

        const activityData = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));

        // Sort client-side by timestamp (or date fallback), newest first
        activityData.sort((a: any, b: any) => {
          const tA = a.timestamp?.toMillis?.() || a.date?.toMillis?.() || 0;
          const tB = b.timestamp?.toMillis?.() || b.date?.toMillis?.() || 0;
          return tB - tA;
        });

        setActivities(activityData);
        calculateStreakAndBadges(activityData);
      } catch (err: any) {
        console.error("Error processing activities snapshot:", err);
      } finally {
        setLoadingActivities(false);
      }
    }, (error) => {
      // Firestore error (permissions, network, etc.) — show 0s, don't block UI
      console.error("Firestore onSnapshot error (activities):", error);
      setActivities([]);
      setCalculatedStreak(0);
      setLoadingActivities(false);
    });

    return unsubscribe;
  }, []);

  const triggerNotification = (badge: any) => {
    setNewlyUnlockedBadge(badge);
    notificationY.value = withSequence(
      withSpring(20),
      withDelay(3000, withSpring(-100))
    );
    notificationOpacity.value = withSequence(
      withTiming(1, { duration: 500 }),
      withDelay(3000, withTiming(0, { duration: 500 }))
    );
  };

  const calculateStreakAndBadges = async (activityData: any[]) => {
    const user = auth.currentUser;
    if (!user || !activityData || activityData?.length === 0) {
        setCalculatedStreak(0);
        return;
    }

    try {
        // 1. Calculate Streak by checking unique activity timestamps
        const uniqueDates = Array.from(new Set(activityData.map(a => {
            // Support both legacy 'date' and new 'timestamp'
            const timeSource = a.timestamp || a.date;
            const d = timeSource instanceof Timestamp ? timeSource.toDate() : new Date(timeSource);
            return format(d, 'yyyy-MM-dd');
        }))).sort((a, b) => b.localeCompare(a));

        let currentStreak = 0;
        const today = format(new Date(), 'yyyy-MM-dd');
        const yesterday = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');

        if (uniqueDates[0] === today || uniqueDates[0] === yesterday) {
            currentStreak = 1;
            for (let i = 0; i < uniqueDates.length - 1; i++) {
                const d1 = new Date(uniqueDates[i]);
                const d2 = new Date(uniqueDates[i+1]);
                const diff = differenceInCalendarDays(d1, d2);
                if (diff === 1) {
                    currentStreak++;
                } else {
                    break;
                }
            }
        }
        setCalculatedStreak(currentStreak);

        // Sync streak to Firestore if it has genuinely changed
        if (currentStreak !== stats?.streak && stats !== null) {
            const statsRef = doc(db, "user_stats", user.uid);
            await updateDoc(statsRef, { streak: currentStreak });
        }

        // 2. Check Badge Milestones (Focus Master, etc.)
        const focusSessions = activityData.filter(a => a.type?.toLowerCase() === 'focus').length;
        const morningSessions = activityData.filter(a => {
            const timeSource = a.timestamp || a.date;
            const d = timeSource instanceof Timestamp ? timeSource.toDate() : new Date(timeSource);
            return d.getHours() >= 5 && d.getHours() < 10;
        }).length;
        const calmActivities = activityData.filter(a => ['calm', 'meditation', 'breathing'].includes(a.type?.toLowerCase())).length;
        const meditations = activityData.filter(a => a.type?.toLowerCase() === 'meditation').length;

        const checks = [
            { id: 'week_warrior', condition: currentStreak >= 7 },
            { id: 'focus_pro', condition: focusSessions >= 50 },
            { id: 'focus_newbie', condition: morningSessions >= 10 },
            { id: 'calm_seeker', condition: calmActivities >= 20 },
            { id: 'month_master', condition: currentStreak >= 30 },
            { id: 'zen_master', condition: meditations >= 100 },
        ];

        const newBadgesToUnlock = checks.filter(c => c.condition && !unlockedBadgeIds.includes(c.id));

        if (newBadgesToUnlock.length > 0) {
            const statsRef = doc(db, "user_stats", user.uid);
            const ids = newBadgesToUnlock.map(b => b.id);
            await updateDoc(statsRef, { 
                badges: arrayUnion(...ids) 
            });

            // Trigger visual feedback for the first new badge
            const badge = badgeTemplates.find(b => b.id === ids[0]);
            if (badge) {
                triggerNotification(badge);
            }
        }
    } catch (err) {
        console.error("Streak calculation error:", err);
    }
  };

  const animatedXPStyle = useAnimatedStyle(() => ({
    width: `${xpProgress.value * 100}%`,
  }));

  const notificationStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: notificationY.value }],
    opacity: notificationOpacity.value,
  }));

  const isLoading = loadingStats;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* 🔔 New Badge Notification */}
      <Animated.View style={[styles.notification, notificationStyle]}>
        <LinearGradient
          colors={newlyUnlockedBadge?.colors || ['#4B5563', '#1F2937']}
          style={styles.notificationContent}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <View style={styles.notificationIcon}>
             {newlyUnlockedBadge?.icon && <newlyUnlockedBadge.icon size={20} color="white" />}
          </View>
          <View>
            <Text style={styles.notificationTitle}>New Badge Unlocked!</Text>
            <Text style={styles.notificationName}>{newlyUnlockedBadge?.name}</Text>
          </View>
        </LinearGradient>
      </Animated.View>

      <SafeAreaView edges={['top']} style={{ backgroundColor: "#F9F9F9", zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={20} color="#4B5563" />
          </TouchableOpacity>
          <Text style={[globalStyles.mainTitle, { marginLeft: 15 }]}>Achievements</Text>
        </View>
      </SafeAreaView>

      {isLoading ? (
        <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1A237E" />
            <Text style={styles.loadingText}>Syncing your progress...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
        
        {/* Error Callout if any */}
        {statsError && (
            <View style={styles.errorBanner}>
                <AlertCircle size={16} color="#B91C1C" />
                <Text style={styles.errorBannerText}>{statsError}</Text>
            </View>
        )}

        {/* 🔥 Streak Card */}
        <LinearGradient
            colors={['#FF6B6B', '#FF8E53', '#FFA500']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.streakCard}
        >
            <View style={styles.streakInfo}>
            <View style={styles.streakRow}>
                <Flame size={20} color="white" />
                <Text style={styles.streakLabel}>Current Streak</Text>
            </View>
            <Text style={styles.streakNumber}>{streak}</Text>
            <Text style={styles.streakSubtext}>{streak > 0 ? "Days in a row! 🎉" : "Start your journey today!"}</Text>
            </View>
            <Text style={styles.bigEmoji}>{streak > 0 ? "🔥" : "❄️"}</Text>
        </LinearGradient>

        {/* 📊 Level Progress */}
        <View style={styles.card}>
            <View style={styles.levelHeader}>
            <View>
                <Text style={styles.levelTitle}>Level {level}</Text>
                <Text style={styles.levelSubtitle}>Mindful Explorer</Text>
            </View>
            <Text style={styles.xpText}>{xpInCurrentLevel} / 1000 XP</Text>
            </View>

            <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFill, animatedXPStyle]}>
                <LinearGradient
                colors={['#A8C7FA', '#C4B5FD']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ flex: 1 }}
                />
            </Animated.View>
            </View>
        </View>

        {/* 🏅 Badges */}
        <Text style={styles.sectionTitle}>Badge Collection</Text>

        <View style={styles.badgeGrid}>
            {badgeTemplates.map((badge, index) => {
            const IconComponent = badge.icon;
            const isUnlocked = unlockedBadgeIds.includes(badge.id);

            return (
                <Animated.View
                key={badge.id}
                entering={FadeInUp.delay(index * 100)}
                style={[
                    styles.badgeCard,
                    !isUnlocked && styles.lockedBadgeCard,
                ]}
                >
                <LinearGradient
                    colors={
                    isUnlocked
                        ? badge.colors
                        : (['#D1D5DB', '#9CA3AF'] as const)
                    }
                    style={styles.badgeIconBox}
                >
                    <IconComponent size={24} color="white" />
                </LinearGradient>

                <Text style={[
                    styles.badgeName,
                    !isUnlocked && styles.lockedText
                ]}>
                    {badge.name}
                </Text>

                <Text style={[
                    styles.badgeDesc,
                    !isUnlocked && styles.lockedText
                ]}>
                    {badge.description}
                </Text>
                
                {isUnlocked && (
                    <View style={styles.unlockedBadge}>
                    <CheckCircle2 size={12} color="#10B981" />
                    <Text style={styles.unlockedText}>Unlocked</Text>
                    </View>
                )}
                </Animated.View>
            );
            })}
        </View>

        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9F9F9" },
  content: { padding: 24, paddingBottom: 40 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "flex-start", paddingHorizontal: 24, paddingVertical: 15 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: "white", justifyContent: "center", alignItems: "center", elevation: 3, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  streakCard: { borderRadius: 28, padding: 24, flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  streakInfo: { flex: 1 },
  streakRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  streakLabel: { color: "white", fontSize: 13, opacity: 0.9 },
  streakNumber: { color: "white", fontSize: 44, fontWeight: "bold" },
  streakSubtext: { color: "white", fontSize: 13, opacity: 0.9 },
  bigEmoji: { fontSize: 50 },
  card: { backgroundColor: "white", borderRadius: 24, padding: 20, marginBottom: 24, elevation: 2, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10 },
  levelHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  levelTitle: { fontSize: 18, fontWeight: "bold" },
  levelSubtitle: { fontSize: 13, color: "#6B7280" },
  xpText: { fontSize: 13, color: "#6B7280" },
  progressBarBg: { height: 10, backgroundColor: "#F3F4F6", borderRadius: 5, overflow: "hidden" },
  progressBarFill: { height: "100%", borderRadius: 5, overflow: "hidden" },
  sectionTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 16 },
  badgeGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  badgeCard: { width: (width - 60) / 2, backgroundColor: "white", borderRadius: 20, padding: 16, marginBottom: 12, elevation: 2, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 5 },
  lockedBadgeCard: { backgroundColor: "#F3F4F6", opacity: 0.7 },
  badgeIconBox: { width: 48, height: 48, borderRadius: 14, justifyContent: "center", alignItems: "center", marginBottom: 12 },
  badgeName: { fontSize: 14, fontWeight: "bold", color: "#1F2937", marginBottom: 4 },
  badgeDesc: { fontSize: 10, color: "#6B7280" },
  lockedText: { color: "#9CA3AF" },
  notification: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    zIndex: 100,
    alignItems: 'center',
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    width: '100%',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationTitle: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    opacity: 0.9,
  },
  notificationName: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  unlockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  unlockedText: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
    gap: 8,
  },
  errorBannerText: {
    fontSize: 12,
    color: '#B91C1C',
    flex: 1,
  }
});
