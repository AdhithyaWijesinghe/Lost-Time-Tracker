import React, { useState } from "react";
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
import { User, Mail, Lock, ArrowRight } from "lucide-react-native";

import { Alert, ActivityIndicator } from "react-native";
import { signUp } from "../services/authService";

export default function RegisterScreen() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async () => {
    // 1. Validate fields
    if (!name || !email || !password) {
      Alert.alert("Missing Information", "Please fill in all fields.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Weak Password", "Password must be at least 6 characters.");
      return;
    }

    setIsLoading(true);

    // 2. Attempt registration
    // We pass name separately if we want to store it in Firebase Profile (not just Firestore)
    const { user, error } = await signUp(email, password);

    setIsLoading(false);

    if (error) {
      // 3. Show error if signup fails
      Alert.alert("Registration Failed", error);
    } else if (user) {
      // 4. Check for pending onboarding goals and save them to Firestore
      try {
        const storedGoals = await AsyncStorage.getItem('pending_onboarding_goals');
        if (storedGoals) {
          const { productiveTime, screenLimit, customGoals } = JSON.parse(storedGoals);
          const { writeBatch, doc, collection, serverTimestamp } = require('firebase/firestore');
          const { db } = require('../firebaseConfig');
          const batch = writeBatch(db);

          // Add Productive Time
          const prodRef = doc(collection(db, 'user_goals'));
          batch.set(prodRef, {
            userId: user.uid,
            goalTitle: 'Daily Productive Time',
            targetValue: productiveTime || 2,
            category: 'productive',
            createdAt: serverTimestamp()
          });

          // Add Screen Limit
          const screenRef = doc(collection(db, 'user_goals'));
          batch.set(screenRef, {
            userId: user.uid,
            goalTitle: 'Daily Screen Time Limit',
            targetValue: screenLimit || 4,
            category: 'screen',
            createdAt: serverTimestamp()
          });

          // Add Custom Goals
          if (Array.isArray(customGoals)) {
            customGoals.forEach((goal: any) => {
              const customRef = doc(collection(db, 'user_goals'));
              batch.set(customRef, {
                userId: user.uid,
                goalTitle: goal.title,
                targetValue: 1, // default for custom
                category: 'custom',
                createdAt: serverTimestamp()
              });
            });
          }

          await batch.commit();
          // Clean up the local storage since it's now in Firestore
          await AsyncStorage.removeItem('pending_onboarding_goals');
        }
      } catch (e) {
        console.error("Error migrating onboarding goals:", e);
      }

      // 5. Navigate ONLY after success
      console.log("Registered successfully:", user.email);
      router.replace("/(tabs)/home");
    }
  };


  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View 
          entering={FadeInUp.duration(800)} 
          style={styles.cardContainer}
        >
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Start your journey to mindful productivity
          </Text>

          {/* Full Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputWrapper}>
              <User style={styles.icon} color="#B1B2FF" size={20} />
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                value={name}
                onChangeText={setName}
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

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
                placeholderTextColor="#9CA3AF"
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
                placeholder="Create a password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          {/* Continue Button */}
          <TouchableOpacity 
            style={[styles.continueButton, isLoading && { opacity: 0.7 }]} 
            onPress={handleRegister}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Text style={styles.continueText}>Continue</Text>
                <ArrowRight color="white" size={20} />
              </>
            )}
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Footer Navigation */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/login")}>
              <Text style={styles.signInLink}>Sign in</Text>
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
  continueButton: {
    backgroundColor: "#1D2B8A", 
    height: 56,
    borderRadius: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    gap: 8,
    // iOS Shadow
    shadowColor: "#1D2B8A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    // Android Shadow
    elevation: 5,
  },
  continueText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: "#F0F2F5",
    marginTop: 24,
    marginBottom: 20,
    width: "100%",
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
  signInLink: {
    color: "#1D2B8A",
    fontSize: 14,
    fontWeight: "600",
  },
});