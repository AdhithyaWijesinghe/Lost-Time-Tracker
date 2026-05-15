import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withDelay } from 'react-native-reanimated';
import { format } from 'date-fns';
import {
  Clock,
  Target,
  TrendingUp,
  Smile,
  Smartphone,
  Award,
  ChevronRight,
  Bot
} from 'lucide-react-native';
import { getUserActivities, calculateTotalTime } from '../../services/databaseService';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useUserStats } from '../../hooks/useUserStats';
import { auth, db } from '../../firebaseConfig';
import { collection, query, where, onSnapshot, Timestamp, orderBy } from 'firebase/firestore';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const { userProfile } = useUserProfile();
  const { stats: userStats } = useUserStats();
  const [productiveMinutes, setProductiveMinutes] = useState(0);
  const [screenMinutes, setScreenMinutes] = useState(0);
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  const [currentDate, setCurrentDate] = useState('');

  // Real data from Hooks/Auth
  const displayName = userProfile?.name || auth.currentUser?.displayName || 'User';
  const photoURL = auth.currentUser?.photoURL || null;
  const streak = userStats?.streak ?? 0;

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    // Simple query — no composite index needed
    const q = query(
      collection(db, "activities"),
      where("userId", "==", user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot || snapshot.empty) {
        setProductiveMinutes(0);
        setScreenMinutes(0);
        setLoading(false);
        return;
      }

      // Filter today's activities client-side
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);

      const allActivities = snapshot.docs.map(d => d.data());
      const todayActivities = allActivities.filter(a => {
        const ts = a.timestamp?.toDate?.() || a.date?.toDate?.() || null;
        if (!ts) return false;
        return ts >= startOfDay && ts <= endOfDay;
      });
      
      // Calculate Productive Time (minutes)
      const prodMins = todayActivities
        .filter(a => a.type === 'focus' || a.type === 'productive')
        .reduce((sum, a) => sum + (a.duration || 0), 0);
      
      // Calculate Screen Time (minutes)
      const screenMins = todayActivities
        .filter(a => a.type === 'distraction' || a.type === 'social' || a.type === 'screen')
        .reduce((sum, a) => sum + (a.duration || 0), 0);

      setProductiveMinutes(prodMins || 0);
      setScreenMinutes(screenMins || 0);
      setLoading(false);
    }, (error) => {
      console.error("Firebase Snapshot Error:", error);
      setProductiveMinutes(0);
      setScreenMinutes(0);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const formatPercentage = (mins: number, goalMins: number = 480) => {
    return `${Math.round((mins / goalMins) * 100)}%`;
  };

  const formatTimeDisplay = (totalMinutes: number) => {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  const productiveHours = parseFloat((productiveMinutes / 60).toFixed(1));

  const getInitials = (name: string) => {
    if (!name) return '??';
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const opacity = useSharedValue(0);
  const translateY = useSharedValue(-20);
  const progressWidth = useSharedValue(0);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 800 });
    translateY.value = withTiming(0, { duration: 800 });

    const goal = 4;
    const progress = Math.min(productiveHours / goal, 1);
    progressWidth.value = withDelay(500, withTiming(progress, { duration: 1000 }));

    const updateDateTime = () => {
      const now = new Date();
      const hour = now.getHours();
      let g = 'Good evening';
      if (hour < 12) g = 'Good morning';
      else if (hour < 17) g = 'Good afternoon';
      setGreeting(g);
      setCurrentDate(format(now, 'EEEE, MMMM dd'));
    };

    updateDateTime();
    const interval = setInterval(updateDateTime, 60000);
    return () => clearInterval(interval);
  }, [productiveHours]);

  const animatedHeaderStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  const animatedProgressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value * 100}%`,
  }));


  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#F8FAFC', zIndex: 10 }}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.greeting}>{greeting}, {displayName.split(' ')[0]}</Text>
            <Text style={styles.date}>{currentDate}</Text>
          </View>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => router.push('/editprofile' as any)}
            activeOpacity={0.8}
          >
            {photoURL ? (
              <Image source={{ uri: photoURL }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{getInitials(displayName)}</Text>
            )}
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingTop: 20 }]}>
        <Animated.View style={animatedHeaderStyle}>


        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today's Overview</Text>
          <View style={styles.grid}>
            <View style={[styles.gridItem, { backgroundColor: '#E3F2FD' }]}>
              <Clock color="#7B9AE8" size={20} />
              <Text style={[styles.statNumberText, { color: '#1A237E' }]}>
                {loading ? "0%" : formatPercentage(productiveMinutes, 480)}
              </Text>
              <Text style={styles.statLabel}>Productive</Text>
            </View>
            <View style={[styles.gridItem, { backgroundColor: '#FFF9C4' }]}>
              <Smartphone color="#F9A825" size={20} />
              <Text style={[styles.statNumberText, { color: '#1A237E' }]}>
                {loading ? "0%" : formatPercentage(screenMinutes, 480)}
              </Text>
              <Text style={styles.statLabel}>Screen</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.card} activeOpacity={0.8} onPress={() => router.push('/goals')}>
          <View style={styles.progressHeader}>
            <View style={styles.iconRow}>
              <View style={[styles.smallIcon, { backgroundColor: '#E8F5E9' }]}>
                <Target color="#66BB6A" size={20} />
              </View>
              <View>
                <Text style={styles.labelBold}>Daily Goal</Text>
                <Text style={styles.labelSub}>{formatTimeDisplay(productiveMinutes)} / 4 hours</Text>
              </View>
            </View>
            <Text style={styles.percentageText}>{Math.round((productiveHours / 4) * 100)}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFill, animatedProgressStyle]} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.streakCard} activeOpacity={0.8} onPress={() => router.push('/achievement')}>
          <View style={styles.iconRow}>
            <View style={styles.whiteIcon}>
              <Award color="#FF9800" size={20} />
            </View>
            <View>
              <Text style={styles.labelBold}>{displayName.split(' ')[0]}'s Streak 🔥</Text>
              <Text style={styles.labelSub}>{streak} Days and counting!</Text>
            </View>
          </View>
          <ChevronRight color="#999" size={20} />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.grid}>
          <TouchableOpacity style={styles.actionButton} activeOpacity={0.8} onPress={() => router.push('/time-tracking')}>
            <View style={[styles.smallIcon, { backgroundColor: '#E3F2FD' }]}>
              <TrendingUp color="#7B9AE8" size={20} />
            </View>
            <Text style={styles.actionLabel}>View Details</Text>
            <Text style={styles.actionSub}>Time breakdown</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionButton} activeOpacity={0.8} onPress={() => router.push('/calm')}>
            <View style={[styles.smallIcon, { backgroundColor: '#F3E5F5' }]}>
              <Smile color="#B39DDB" size={20} />
            </View>
            <Text style={styles.actionLabel}> Calm</Text>
            <Text style={styles.actionSub}>Take a breath</Text>
          </TouchableOpacity>
        </View>


        <View style={styles.reminderCard}>
          <Text style={styles.reminderIcon}>💚</Text>
          <Text style={styles.reminderText}>Remember: Progress, not perfection. You're doing great!</Text>
        </View>

      </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F9F9' },
  content: { padding: 24 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingHorizontal: 24, paddingTop: 10 },
  greeting: { fontSize: 24, fontWeight: '800', color: '#1A237E' },
  date: { fontSize: 14, color: '#666', marginTop: 4 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#7B9AE8', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderWidth: 1.5, borderColor: 'white' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 22 },
  avatarText: { color: 'white', fontWeight: 'bold', fontSize: 16 },
  card: { backgroundColor: 'white', borderRadius: 24, padding: 20, marginBottom: 16, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 10 },
  cardTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 16 },
  grid: { flexDirection: 'row', gap: 12 },
  gridItem: { flex: 1, borderRadius: 20, padding: 16 },
  statNumberText: { fontSize: 18, fontWeight: 'bold', color: '#333', marginTop: 8 },
  statLabel: { fontSize: 12, color: '#666', marginTop: 2 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  smallIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  labelBold: { fontWeight: 'bold', color: '#333' },
  labelSub: { fontSize: 12, color: '#888' },
  percentageText: { color: '#66BB6A', fontWeight: 'bold' },
  progressBarBg: { height: 8, backgroundColor: '#F0F0F0', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#66BB6A', borderRadius: 4 },
  streakCard: { backgroundColor: '#FFE0B2', padding: 20, borderRadius: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  whiteIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 16 },
  actionButton: { flex: 1, backgroundColor: 'white', padding: 16, borderRadius: 20, elevation: 2 },
  actionLabel: { fontWeight: 'bold', color: '#333', marginTop: 8 },
  actionSub: { fontSize: 11, color: '#888' },
  reminderCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E9', padding: 16, borderRadius: 20, marginTop: 16, marginBottom: 20 },
  reminderIcon: { fontSize: 14, marginRight: 8 },
  reminderText: { flex: 1, fontSize: 14, color: '#2E7D32', lineHeight: 20 }
});
