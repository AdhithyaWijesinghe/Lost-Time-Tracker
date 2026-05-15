import React, { useState } from "react"; // Added missing useState import
import { useRouter } from "expo-router";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";
import { Mail, Lock, ArrowRight } from "lucide-react-native";

import { Alert, ActivityIndicator } from "react-native";
import { logIn } from "../services/authService";

export default function LoginScreen() {
  const router = useRouter();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    // 1. Validate fields
    if (!email || !password) {
      Alert.alert("Missing Information", "Please enter both email and password.");
      return;
    }

    console.log("🛠️ Auth Debug: Attempting login...");
    console.log("📍 Email:", email);
    console.log("📍 Password:", password);

    setIsLoading(true);

    // 2. Attempt login
    const { user, error } = await logIn(email, password);

    setIsLoading(false);

    if (error) {
      // 3. Show Firebase error if login fails
      console.log("❌ Auth Error:", error);
      Alert.alert("Login Failed", error);
    } else if (user) {
      // 4. Clear any pending onboarding goals if they exist
      try {
          const AsyncStorage = require('@react-native-async-storage/async-storage').default;
          await AsyncStorage.removeItem('pending_onboarding_goals');
      } catch (e) {
          console.error("Error clearing onboarding goals:", e);
      }

      // 5. Navigate ONLY after success
      console.log("✅ Auth Success! User:", user.email);
      router.replace("/(tabs)/home");
    }
  };



  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View 
          entering={FadeInUp.duration(800)} 
          style={styles.cardContainer}
        >
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            Continue your journey to better time management
          </Text>

          {/* Email Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrapper}>
              <Mail style={styles.icon} color="#B1B2FF" size={20} />
              <TextInput
                style={styles.input}
                placeholder="your@email.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Password Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrapper}>
              <Lock style={styles.icon} color="#B1B2FF" size={20} />
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          {/* Sign In Button */}
          <TouchableOpacity 
            style={[styles.signInButton, isLoading && { opacity: 0.7 }]} 
            onPress={handleLogin}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Text style={styles.signInText}>Sign In</Text>
                <ArrowRight color="white" size={20} />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.forgotPassword}>
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/signup")}>
              <Text style={styles.signUpLink}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F0F2F5",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  cardContainer: {
    width: "90%",
    backgroundColor: "white",
    borderRadius: 25,
    paddingHorizontal: 30,
    paddingTop: 30,
    paddingBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    color: "#1A237E",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginBottom: 32,
    textAlign: "center",
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: "#4B5563",
    marginBottom: 8,
    marginLeft: 4,
    fontWeight: "600",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAFAFA",
    borderWidth: 1.5,
    borderColor: "#B1B2FF",
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 56,
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#1F2937",
  },
  divider: {
    height: 1,
    backgroundColor: "#F0F2F5",
    marginTop: 24,
    marginBottom: 20,
    width: "100%",
  },
  forgotPassword: {
    alignSelf: "center",
    marginBottom: 16,
  },
  forgotPasswordText: {
    color: "#1D2B8A",
    fontSize: 14,
    fontWeight: "600",
  },
  signInButton: {
    backgroundColor: "#1D2B8A",
    height: 56,
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#1D2B8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  signInText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 8,
  },
  footerText: {
    color: "#6B7280",
    fontSize: 14,
  },
  signUpLink: {
    color: "#1D2B8A",
    fontSize: 14,
    fontWeight: "600",
  },
});