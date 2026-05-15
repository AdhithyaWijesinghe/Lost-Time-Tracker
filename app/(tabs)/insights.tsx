import React, { useState, useMemo, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { BarChart, LineChart } from "react-native-gifted-charts";
import { TrendingUp, TrendingDown, Clock, Award, ArrowLeft } from "lucide-react-native";
import { 
  startOfWeek, 
  endOfWeek, 
  startOfMonth, 
  endOfMonth, 
  subDays, 
  format, 
  eachDayOfInterval,
  isSameDay,
  isWithinInterval,
  addDays,
  startOfDay
} from "date-fns";

import { auth, db } from "../../firebaseConfig";
import { getUserAppUsage, getUserGoals, getUserActivities } from "../../services/databaseService";
import { DailyLog, Goal, AppLog, Activity } from "../../types/database";
import { collection, query, where, getDocs, orderBy, Timestamp } from "firebase/firestore";

const { width } = Dimensions.get("window");

const COLORS = {
  deepBlue: "#1A237E",
  tealGreen: "#14B8A6",
  softRed: "#EF4444",
  orange: "#F97316",
  primaryGrad: ["#A8C7FA", "#C4B5FD"] as const,
  winsGrad: ["#FEF08A", "#F59E0B"] as const,
  bgLight: "#F8F9FE",
  white: "#FFFFFF",
};

export default function InsightsScreen() {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [userGoals, setUserGoals] = useState<Goal[]>([]);

  const isWeek = viewMode === "week";

  useEffect(() => {
    fetchData();
  }, [viewMode, auth.currentUser?.uid]);

  const fetchData = async () => {
    const userId = auth.currentUser?.uid;
    if (!userId) {
        setLoading(false);
        return;
    }

    setLoading(true);
    try {
      let start: Date;
      let end: Date;

      if (isWeek) {
        end = new Date();
        start = subDays(end, 6);
      } else {
        start = startOfMonth(new Date());
        end = endOfMonth(new Date());
      }

      // Fetch from app_usage instead of daily_logs per request
      const appUsageRef = collection(db, "app_usage");
      const qUsage = query(
        appUsageRef,
        where("userId", "==", userId),
        where("timestamp", ">=", Timestamp.fromDate(start)),
        where("timestamp", "<=", Timestamp.fromDate(end)),
        orderBy("timestamp", "desc")
      );

      const querySnapshot = await getDocs(qUsage);
      // FIXED MAPPING: Strict querySnapshot.docs.map pattern
      const usageData = querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      })) as AppLog[];

      const fetchedGoals = await getUserGoals(userId);

      // Map usageData into daily logs for the chart
      const dailyMap: { [key: string]: DailyLog } = {};
      
      usageData.forEach(log => {
        const d = log.timestamp?.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
        const key = format(d, 'yyyy-MM-dd');
        if (!dailyMap[key]) {
          dailyMap[key] = { userId, date: key, productiveTime: 0, screenTime: 0, unproductiveTime: 0, goalsMet: 0, timestamp: log.timestamp };
        }
        // Assuming app_usage represents screenTime in minutes, convert to hours
        dailyMap[key].screenTime += (log.timeSpent || 0) / 60;
      });

      setLogs(Object.values(dailyMap));
      setUserGoals(fetchedGoals);
    } catch (error) {
      console.error("Error fetching analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get productive goal value
  const prodGoalValue = useMemo(() => {
    const prodGoal = userGoals.find(g => g.type === 'productive');
    return prodGoal ? prodGoal.value : 4; // Default 4 hours if not set
  }, [userGoals]);

  // Process data for the selected period
  const processedData = useMemo(() => {
    const now = new Date();
    let days: Date[] = [];
    
    if (isWeek) {
      days = eachDayOfInterval({
        start: subDays(now, 6),
        end: now
      });
    } else {
      days = eachDayOfInterval({
        start: startOfMonth(now),
        end: endOfMonth(now)
      });
    }

    // Map logs to days
    const fullLogs = days.map(day => {
      const log = logs.find(l => {
        const logDate = l.timestamp?.toDate ? l.timestamp.toDate() : new Date(l.date);
        return isSameDay(logDate, day);
      });
      
      return log || {
        productiveTime: 0,
        screenTime: 0,
        unproductiveTime: 0,
        goalsMet: 0,
        date: format(day, 'yyyy-MM-dd')
      };
    });

    return fullLogs;
  }, [logs, isWeek]);

  // Averages calculation
  const stats = useMemo(() => {
    if (processedData.length === 0) return { avgProd: "0.0", avgScreen: "0.0", avgUnprod: "0.0" };
    
    const totalProd = processedData.reduce((sum, d) => sum + d.productiveTime, 0);
    const totalScreen = processedData.reduce((sum, d) => sum + d.screenTime, 0);
    const totalUnprod = processedData.reduce((sum, d) => sum + d.unproductiveTime, 0);

    return {
      avgProd: (totalProd / processedData.length).toFixed(1),
      avgScreen: (totalScreen / processedData.length).toFixed(1),
      avgUnprod: (totalUnprod / processedData.length).toFixed(1)
    };
  }, [processedData]);

  // Chart data formatting
  const chartData = useMemo(() => {
    if (isWeek) {
      return {
        bar: processedData.map((d, idx) => ({
          value: d.productiveTime,
          label: format(addDays(subDays(new Date(), 6), idx), 'EEE').charAt(0),
          frontColor: "#7B9AE8"
        })),
        line: processedData.map((d, idx) => ({
          value: d.screenTime,
          label: format(addDays(subDays(new Date(), 6), idx), 'EEE').charAt(0)
        }))
      };
    } else {
      // Monthly: Aggregate into 4-week blocks
      const weeklyAggregation: { productive: number, screen: number }[] = [
        { productive: 0, screen: 0 },
        { productive: 0, screen: 0 },
        { productive: 0, screen: 0 },
        { productive: 0, screen: 0 }
      ];

      processedData.forEach((d, idx) => {
        const weekIdx = Math.min(3, Math.floor(idx / 7));
        weeklyAggregation[weekIdx].productive += d.productiveTime;
        weeklyAggregation[weekIdx].screen += d.screenTime;
      });

      return {
        bar: weeklyAggregation.map((w, idx) => ({
          value: w.productive / 7, // Average for that week block
          label: `W${idx + 1}`,
          frontColor: "#7B9AE8"
        })),
        line: weeklyAggregation.map((w, idx) => ({
          value: w.screen / 7,
          label: `W${idx + 1}`
        }))
      };
    }
  }, [processedData, isWeek]);

  // Wins calculation
  const wins = useMemo(() => {
    const dailyGoalsMet = processedData.filter(d => d.productiveTime >= prodGoalValue).length;
    
    // Calculate streak
    let currentStreak = 0;
    let longestStreak = 0;
    
    processedData.forEach(d => {
      if (d.productiveTime >= prodGoalValue) {
        currentStreak++;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
      } else {
        currentStreak = 0;
      }
    });

    return {
      goalsMet: dailyGoalsMet,
      streak: longestStreak
    };
  }, [processedData, prodGoalValue]);

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.deepBlue} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.bgLight, zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.push('/home')}>
            <ArrowLeft size={24} color={COLORS.deepBlue} />
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Analytics</Text>
            <Text style={styles.subtitle}>Your progress over time</Text>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>

        {/* Timeframe Selector */}
        <View style={styles.selectorContainer}>
          {(["week", "month"] as const).map((t) => {
            const isActive = viewMode === t;
            const label = t === "week" ? "This Week" : "This Month";
            return (
              <TouchableOpacity
                key={t}
                onPress={() => setViewMode(t)}
                activeOpacity={0.8}
                style={{ flex: 1 }}
              >
                {isActive ? (
                  <LinearGradient
                    colors={COLORS.primaryGrad}
                    style={styles.activeBtn}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    <Text style={styles.activeBtnText}>{label}</Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.inactiveBtn}>
                    <Text style={styles.inactiveBtnText}>{label}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.statsContainer}>
          <View style={[styles.statCard, { backgroundColor: "#EDFDF8" }]}>
            <View style={styles.statHeader}>
              <View style={[styles.iconCircle, { backgroundColor: "#CCFBF1" }]}>
                <TrendingUp size={16} color={COLORS.tealGreen} />
              </View>
            </View>
            <Text style={styles.statLabel}>Avg Prod.</Text>
            <Text style={[styles.statValue, { color: COLORS.tealGreen }]}>{stats.avgProd}h</Text>
          </View>

          <View style={[styles.statCard, { backgroundColor: "#FFF7ED" }]}>
            <View style={styles.statHeader}>
              <View style={[styles.iconCircle, { backgroundColor: "#FFEDD5" }]}>
                <TrendingDown size={16} color={COLORS.orange} />
              </View>
            </View>
            <Text style={styles.statLabel}>Avg Screen</Text>
            <Text style={[styles.statValue, { color: COLORS.orange }]}>{stats.avgScreen}h</Text>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: "#FEF2F2" }]}>
            <View style={styles.statHeader}>
              <View style={[styles.iconCircle, { backgroundColor: "#FEE2E2" }]}>
                <Clock size={16} color={COLORS.softRed} />
              </View>
            </View>
            <Text style={styles.statLabel}>Avg Unprod.</Text>
            <Text style={[styles.statValue, { color: COLORS.softRed }]}>{stats.avgUnprod}h</Text>
          </View>
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Productive Time</Text>
          <BarChart
            data={chartData.bar}
            barWidth={22}
            noOfSections={4}
            barBorderRadius={6}
            frontColor="#7B9AE8"
            yAxisThickness={0}
            xAxisThickness={0}
            hideRules
            yAxisTextStyle={styles.axisText}
            xAxisLabelTextStyle={styles.axisText}
            height={150}
            isAnimated
          />
        </View>

        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Screen Time Trend</Text>
          <LineChart
            data={chartData.line}
            height={150}
            thickness={3}
            color={COLORS.orange}
            hideRules
            yAxisThickness={0}
            xAxisThickness={0}
            dataPointsColor={COLORS.orange}
            yAxisTextStyle={styles.axisText}
            xAxisLabelTextStyle={styles.axisText}
            curved
            isAnimated
          />
        </View>

        <LinearGradient colors={COLORS.winsGrad} style={styles.awardCard}>
          <View style={styles.awardHeader}>
            <View style={styles.awardIconBg}>
              <Award size={20} color="#F59E0B" />
            </View>
            <View>
              <Text style={styles.awardTitle}>{isWeek ? "Weekly Wins" : "Monthly Wins"}</Text>
              <Text style={styles.awardSub}>You're crushing your goals!</Text>
            </View>
          </View>
          <View style={styles.awardList}>
            <Text style={styles.awardItem}>🏆 Daily goals met: {wins.goalsMet}</Text>
            <Text style={styles.awardItem}>🔥 Longest streak: {wins.streak} days</Text>
            <Text style={styles.awardItem}>📉 Consistent progress tracked</Text>
          </View>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgLight },
  scrollPadding: { padding: 24, paddingBottom: Platform.OS === 'ios' ? 120 : 100 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 0, paddingHorizontal: 24, paddingBottom: 15, paddingTop: 10, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "800", color: COLORS.deepBlue, marginBottom: 2 },
  subtitle: { fontSize: 16, color: "#666" },
  selectorContainer: { flexDirection: "row", gap: 12, marginBottom: 24 },
  activeBtn: { paddingVertical: 12, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  activeBtnText: { color: "#FFF", fontWeight: "700", fontSize: 14 },
  inactiveBtn: { paddingVertical: 12, borderRadius: 28, backgroundColor: "#FFF", alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#E0E0E0' },
  inactiveBtnText: { color: "#777", fontWeight: "600", fontSize: 14 },
  statsContainer: { flexDirection: "row", gap: 10, marginBottom: 24 },
  statCard: { 
    flex: 1, borderRadius: 28, padding: 16, alignItems: "center", 
    ...Platform.select({ 
      ios: { shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }, 
      android: { elevation: 3 }
    }) 
  },
  statHeader: { marginBottom: 8 },
  iconCircle: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  statLabel: { fontSize: 11, color: "#666", fontWeight: "600", marginBottom: 4, textAlign: "center" },
  statValue: { fontSize: 18, fontWeight: "bold" },
  chartCard: { 
    backgroundColor: "#FFF", borderRadius: 28, padding: 20, marginBottom: 20, 
    ...Platform.select({ 
      ios: { shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 10 }, 
      android: { elevation: 2 }
    }) 
  },
  chartTitle: { fontSize: 16, fontWeight: "700", color: COLORS.deepBlue, marginBottom: 20 },
  axisText: { color: "#AAA", fontSize: 10 },
  awardCard: { borderRadius: 28, padding: 24, marginBottom: 20 },
  awardHeader: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  awardIconBg: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#FFF", alignItems: "center", justifyContent: "center" },
  awardTitle: { fontSize: 18, fontWeight: "700", color: COLORS.deepBlue },
  awardSub: { fontSize: 13, color: "#7A6A30", marginTop: 2 },
  awardList: { gap: 10 },
  awardItem: { fontSize: 14, color: "#5C522B", fontWeight: "600" },
});
