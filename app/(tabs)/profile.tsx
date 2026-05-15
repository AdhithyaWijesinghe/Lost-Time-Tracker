import React from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "react-native";
import {
  User,
  Bell,
  Shield,
  HelpCircle,
  LogOut,
  ChevronRight,
  Moon,
  Smartphone,
  Users,
  UsersRound,
  ArrowLeft,
  LifeBuoy,
  Edit,
} from "lucide-react-native";
import { useUserProfile } from "../../hooks/useUserProfile";
import { auth } from "../../firebaseConfig";

// Professional Color Palette
const COLORS = {
  deepBlue: "#1A237E",
  tealGreen: "#00796B",
  softRed: "#EF5350",
  // 'as const' is critical to prevent the Overload error we fixed earlier
  primaryGrad: ["#A8C7FA", "#C4B5FD"] as const,
  bgLight: "#F8F9FE",
  white: "#FFFFFF",
  border: "#F1F5F9",
};

const menuItems = [
  {
    icon: Bell,
    label: "Notifications & Reminders",
    path: "/notifications",
    color: "#7B9AE8",
    bg: "#E3F2FD",
  },
  {
    icon: Users,
    label: "Accountability Partner",
    path: "/accountability",
    color: "#B39DDB",
    bg: "#F3E5F5",
  },
  {
    icon: UsersRound,
    label: "My Partners",
    path: "/my-partners",
    color: "#4ADE80",
    bg: "#DCFCE7",
  },
  {
    icon: Smartphone,
    label: "Screen Time Goals",
    path: "/goals",
    color: "#80DEEA",
    bg: "#E0F7FA",
  },
];

export default function ProfileScreen() {
  const router = useRouter();
  const { userProfile } = useUserProfile();
  const user = auth.currentUser;

  const displayName = userProfile?.name || user?.displayName || "User";
  const userEmail = user?.email || "No email";
  const photoURL = userProfile?.photoURL || user?.photoURL || null;

  const handleNavigation = (path: string) => {
    if (path) {
      // router.push accepts a string, casting to any prevents TS path errors
      router.push(path as any);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.bgLight, zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <ArrowLeft size={24} color={COLORS.deepBlue} />
          </TouchableOpacity>
          <Text style={styles.title}>Profile</Text>
        </View>
      </SafeAreaView>

      <ScrollView 
        showsVerticalScrollIndicator={false} 
        contentContainerStyle={styles.scrollPadding}
      >

        {/* User Info Card */}
        {/* User Info Card - Now Clickable */}
        <TouchableOpacity 
          activeOpacity={0.9} 
          onPress={() => router.push("/editprofile" as any)}
        >
          <LinearGradient
            colors={COLORS.primaryGrad}
            style={styles.profileCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={[styles.userInfoRow, { marginBottom: 0 }]}>
              <View style={styles.avatarContainer}>
                {photoURL ? (
                  <Image source={{ uri: photoURL }} style={styles.avatarImg} />
                ) : (
                  <User size={32} color="#7B9AE8" />
                )}
                <View style={styles.editBadge}>
                  <Edit size={12} color={COLORS.white} />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName}>{displayName}</Text>
                <Text style={styles.userEmail}>{userEmail}</Text>
              </View>
              <ChevronRight size={20} color="rgba(255,255,255,0.7)" />
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Settings Menu */}
        <View style={styles.menuContainer}>
          {menuItems.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  index === menuItems.length - 1 && { borderBottomWidth: 0 }
                ]}
                onPress={() => handleNavigation(item.path)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconWrapper, { backgroundColor: item.bg }]}>
                  <IconComponent size={20} color={item.color} />
                </View>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <ChevronRight size={20} color="#CBD5E1" />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* App Settings Section */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <View style={[styles.iconWrapper, { backgroundColor: "#F3E5F5" }]}>
                <Moon size={20} color="#B39DDB" />
              </View>
              <View style={{ marginLeft: 12 }}>
                <Text style={styles.menuLabelSmall}>Dark Mode</Text>
                <Text style={styles.comingSoon}>Coming soon</Text>
              </View>
            </View>
            {/* Visual Toggle */}
            <View style={styles.toggleTrack}>
              <View style={styles.toggleThumb} />
            </View>
          </View>
        </View>

        {/* Version Info */}
        <Text style={styles.versionText}>Lost Time Tracker v1.0.0</Text>

        {/* Logout Button */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={() => router.replace("/login" as any)}
          activeOpacity={0.8}
        >
          <LogOut size={20} color={COLORS.softRed} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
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
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 15,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2 },
      android: { elevation: 1 },
    }),
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: COLORS.deepBlue,
  },
  profileCard: {
    borderRadius: 28,
    padding: 24,
    marginBottom: 24,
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
  avatarImg: {
    width: "100%",
    height: "100%",
    borderRadius: 32,
  },
  editBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: COLORS.tealGreen,
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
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
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.white,
  },
  statLabel: {
    fontSize: 10,
    color: COLORS.white,
    marginTop: 2,
    fontWeight: "600",
  },
  menuContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    overflow: "hidden",
    marginBottom: 24,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 10 },
      android: { elevation: 2 }
    })
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  menuLabel: {
    flex: 1,
    marginLeft: 16,
    fontSize: 16,
    fontWeight: "600",
    color: "#334155",
  },
  menuLabelSmall: {
    fontSize: 16,
    fontWeight: "600",
    color: "#334155",
  },
  settingsSection: {
    backgroundColor: COLORS.white,
    borderRadius: 28,
    padding: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.deepBlue,
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between", // Fixed alignment
  },
  settingInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  comingSoon: {
    fontSize: 12,
    color: "#94A3B8",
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
  versionText: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 13,
    marginBottom: 24,
  },
  logoutButton: {
    backgroundColor: COLORS.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
    borderRadius: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  logoutText: {
    color: COLORS.softRed,
    fontWeight: "700",
    fontSize: 16,
    marginLeft: 8,
  },
});