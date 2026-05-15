import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, Dimensions, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { globalStyles } from '../constants/globalStyles';
import {
  User,
  Bell,
  Shield,
  HelpCircle,
  LogOut,
  ChevronRight,
  Moon,
  Smartphone,
  ArrowLeft,
  Settings,
  Monitor,
  Heart,
  Info
} from 'lucide-react-native';
import { userData } from './data/userData';

const { width } = Dimensions.get('window');

const COLORS = {
  purpleGrad: ["#A8C7FA", "#C4B5FD"] as const, // matching Profile aesthetic
  white: "#FFFFFF",
  bgLight: "#F8F9FE",
  textDark: "#1A237E",
  textGray: "#94A3B8",
  danger: "#EF5350",
  border: "#F1F5F9",
};

export default function SettingsScreen() {
  const router = useRouter();

  const settingsItems = [
    {
      icon: Bell,
      label: "Notifications",
      sub: "Alerts, sounds, reminders",
      color: "#7B9AE8",
      bg: "#E3F2FD",
    },
    {
      icon: Smartphone,
      label: "App Usage",
      sub: "Screen time, restrictions",
      color: "#F9A825",
      bg: "#FFF9C4",
    },
    {
      icon: Shield,
      label: "Security",
      sub: "Password, biometric login",
      color: "#66BB6A",
      bg: "#E8F5E9",
    },
    {
      icon: Heart,
      label: "Health Data",
      sub: "Wellness, sleep sync",
      color: "#EF5350",
      bg: "#FFEBEE",
    },
    {
      icon: Monitor,
      label: "Display",
      sub: "Theme, font size",
      color: "#B39DDB",
      bg: "#F3E5F5",
    },
    {
      icon: Info,
      label: "About",
      sub: "Version, legal info",
      color: "#78909C",
      bg: "#ECEFF1",
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.bgLight, zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={24} color={COLORS.textDark} />
          </TouchableOpacity>
          <Text style={globalStyles.mainTitle}>Account Settings</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>

        {/* Profile Card / Purple Gradient Box */}
        <LinearGradient
          colors={COLORS.purpleGrad}
          style={styles.profileCard}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.userInfoRow}>
            <View style={styles.avatarContainer}>
              <User size={32} color="#7B9AE8" />
            </View>
            <View>
              <Text style={styles.userName}>{userData.name}</Text>
              <Text style={styles.userEmail}>{userData.email}</Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{userData.streak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{userData.level}</Text>
              <Text style={styles.statLabel}>Level</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNumber}>{userData.badges}</Text>
              <Text style={styles.statLabel}>Badges</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Settings List */}
        <Text style={styles.sectionTitle}>General Settings</Text>
        <View style={styles.menuContainer}>
          {settingsItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.menuItem,
                index === settingsItems.length - 1 && { borderBottomWidth: 0 }
              ]}
              activeOpacity={0.7}
            >
              <View style={[styles.iconWrapper, { backgroundColor: item.bg }]}>
                <item.icon size={20} color={item.color} />
              </View>
              <View style={styles.menuTextContent}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuSub}>{item.sub}</Text>
              </View>
              <ChevronRight size={20} color="#CBD5E1" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Dark Mode Toggle Placeholder */}
        <View style={styles.menuContainer}>
          <View style={styles.menuItem}>
            <View style={[styles.iconWrapper, { backgroundColor: "#F3E5F5" }]}>
              <Moon size={20} color="#B39DDB" />
            </View>
            <View style={styles.menuTextContent}>
              <Text style={styles.menuLabel}>Dark Mode</Text>
              <Text style={styles.menuSub}>System theme</Text>
            </View>
            <View style={styles.toggleTrack}>
              <View style={styles.toggleThumb} />
            </View>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={() => router.replace("/login" as any)}
          activeOpacity={0.8}
        >
          <LogOut size={20} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>Lost Time Tracker v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgLight,
  },
  scrollPadding: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingVertical: 15,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
      android: { elevation: 1 },
    }),
  },
  profileCard: {
    borderRadius: 28,
    padding: 24,
    marginBottom: 32,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 20 },
      android: { elevation: 8 },
    }),
  },
  userInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  userName: {
    fontSize: 20,
    fontWeight: "700",
    color: COLORS.white,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.white,
    opacity: 0.8,
  },
  statsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statBox: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 20,
    padding: 12,
    alignItems: "center",
    width: "30%",
  },
  statNumber: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.white,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.white,
    marginTop: 2,
    fontWeight: "600",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textDark,
    marginBottom: 16,
    marginLeft: 4,
  },
  menuContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    overflow: "hidden",
    marginBottom: 16,
    padding: 8,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 10 },
      android: { elevation: 2 }
    })
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  menuTextContent: {
    flex: 1,
    marginLeft: 16,
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#334155",
  },
  menuSub: {
    fontSize: 12,
    color: COLORS.textGray,
    marginTop: 2,
  },
  logoutButton: {
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    borderRadius: 24,
    marginTop: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  logoutText: {
    color: COLORS.danger,
    fontWeight: "700",
    fontSize: 16,
    marginLeft: 8,
  },
  versionText: {
    textAlign: "center",
    color: COLORS.textGray,
    fontSize: 12,
    marginBottom: 40,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#E2E8F0",
    padding: 2,
    justifyContent: "center",
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.white,
  },
});
