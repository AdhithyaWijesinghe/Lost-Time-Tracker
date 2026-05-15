import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Switch,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { 
  ArrowLeft, 
  Volume2, 
  VolumeX, 
  ChevronRight, 
  CheckCircle2, 
  Leaf, 
  Eye, 
  Wind, 
  MessageCircle, 
  Heart,
  Trees,
  X
} from 'lucide-react-native';
import { Audio } from 'expo-av';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withTiming,
  FadeIn,
  FadeOut
} from 'react-native-reanimated';
import { db, auth } from '../firebaseConfig';
import { doc, updateDoc, increment, getDoc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';

const { width } = Dimensions.get('window');

const PROMPTS = [
  {
    id: 1,
    icon: <Eye size={32} color="#1A2151" />,
    text: "Look around. Find something small you usually ignore.",
    emoji: "👀"
  },
  {
    id: 2,
    icon: <Wind size={32} color="#1A2151" />,
    text: "Take a slow breath. What do you hear?",
    emoji: "🌬️"
  },
  {
    id: 3,
    icon: <Trees size={32} color="#1A2151" />,
    text: "Notice one thing in nature (tree, sky, wind).",
    emoji: "🌿"
  },
  {
    id: 4,
    icon: <MessageCircle size={32} color="#1A2151" />,
    text: "Think: why are you grateful for this moment?",
    emoji: "💭"
  },
  {
    id: 5,
    icon: <Heart size={32} color="#1A2151" />,
    text: "Say thank you silently.",
    emoji: "❤️"
  }
];

const GratitudeWalk = () => {
  const router = useRouter();
  const { mood } = useLocalSearchParams<{ mood: string }>();
  
  const [isStarted, setIsStarted] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true); // New mindfulness audio toggle
  const [reflection, setReflection] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [chime, setChime] = useState<Audio.Sound | null>(null);

  const progress = useSharedValue(0);

  useEffect(() => {
    // Initial setup if any
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (sound) {
          sound.stopAsync();
          sound.unloadAsync();
        }
        if (chime) {
          chime.stopAsync();
          chime.unloadAsync();
        }
      };
    }, [sound, chime])
  );


  const playBackgroundAudio = async () => {
    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: 'https://github.com/AdhithyaWijesinghe/lost-time-audio/raw/81d2bcdf55ec44db4bccf5252fcdd8b979538a28/music11.mp3' }, // Deep Sleep Rain
        { shouldPlay: true, isLooping: true, volume: 0.3 }
      );
      setSound(newSound);
    } catch (error) {
      console.error("Error playing background audio:", error);
    }
  };

  const playChime = async () => {
    try {
      const { sound: newChime } = await Audio.Sound.createAsync(
        { uri: 'https://www.soundjay.com/buttons/sounds/button-37a.mp3' }, // Short soft chime
        { shouldPlay: true, volume: 0.4 }
      );
      setChime(newChime);
      // Automatically unload chime after it plays
      setTimeout(() => {
        newChime.unloadAsync();
      }, 2000);
    } catch (error) {
      console.error("Error playing chime:", error);
    }
  };

  const handleNext = () => {
    playChime(); // Play chime on every step transition
    if (currentStep < PROMPTS.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);
      progress.value = withTiming((nextStep + 1) / PROMPTS.length);
    } else {
      setIsCompleted(true);
    }
  };

  const handleStart = () => {
    setIsStarted(true);
    if (isAudioEnabled) {
      playBackgroundAudio();
    }
    progress.value = withTiming(1 / PROMPTS.length);
  };

  const [showConfetti, setShowConfetti] = useState(false);

  const handleFinish = async () => {
    if (reflection.trim().length < 5) {
      Alert.alert("Reflect", "Please write a short reflection of what you noticed.");
      return;
    }

    const user = auth.currentUser;
    if (!user) return;

    setIsSaving(true);
    try {
      // STEP 1: Save to gratitude_walks
      console.log("Attempting to save to gratitude_walks...");
      try {
        await addDoc(collection(db, 'gratitude_walks'), {
          userId: user.uid,
          mood: mood || 'Balanced',
          activityType: 'Mindful Activity',
          action: 'Gratitude Walk',
          observation: reflection,
          createdAt: serverTimestamp()
        });
        console.log("✅ STEP 1 SUCCESS: Saved to gratitude_walks");
      } catch (err: any) {
        console.error("❌ STEP 1 FAILED (gratitude_walks):", err.message);
        throw err; // Re-throw to catch in outer block
      }

      // STEP 2: Update user_stats
      console.log("Attempting to update user_stats...");
      try {
        const userRef = doc(db, 'user_stats', user.uid);
        const userSnap = await getDoc(userRef);
        const now = new Date();

        let updates: any = {
          xp: increment(10),
          last_activity: now,
          total_activities: increment(1)
        };

        if (userSnap.exists()) {
          const data = userSnap.data();
          const lastSession = data.last_activity?.toDate();
          
          if (lastSession) {
            const diffInHours = (now.getTime() - lastSession.getTime()) / (1000 * 60 * 60);
            if (diffInHours <= 24) {
              updates.streak = increment(1);
            } else if (diffInHours > 48) {
              updates.streak = 1;
            }
          } else {
            updates.streak = 1;
          }
          await updateDoc(userRef, updates);
        } else {
          updates = {
            xp: 10,
            streak: 1,
            last_activity: now,
            total_activities: 1
          };
          await setDoc(userRef, updates);
        }
        console.log("✅ STEP 2 SUCCESS: Updated user_stats");
      } catch (err: any) {
        console.error("❌ STEP 2 FAILED (user_stats):", err.message);
        throw err;
      }
      
      if (sound) {
        await sound.stopAsync();
        await sound.unloadAsync(); // Explicitly unload to prevent leaks
        setSound(null);
      }

      setShowConfetti(true);
      // Show "Progress Saved" feedback
      Alert.alert("Progress Saved", "Your Gratitude Walk has been recorded! 🎉", [
        { text: "OK", onPress: () => router.replace('/calm') }
      ]);
      
      // Also fallback navigation after delay if alert is dismissed
      setTimeout(() => {
        router.replace('/calm');
      }, 5000);

    } catch (error: any) {
      console.error("FINAL ERROR:", error.message);
      Alert.alert(
        "Permission Denied",
        "It looks like your Firestore Security Rules are blocking this action. Please check the console logs for 'STEP 1' or 'STEP 2' to see which collection is failing."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`
  }));

  const ConfettiPiece = ({ index }: { index: number }) => {
    const fall = useSharedValue(0);
    const side = useSharedValue(Math.random() * width);
    const rotate = useSharedValue(0);
    const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEEAD'];

    useEffect(() => {
      fall.value = withTiming(800, { duration: 2000 + Math.random() * 1000 });
      rotate.value = withTiming(360, { duration: 1000 + Math.random() * 1000 });
    }, []);

    const style = useAnimatedStyle(() => ({
      position: 'absolute',
      top: -20,
      left: side.value,
      width: 10,
      height: 10,
      backgroundColor: colors[index % colors.length],
      borderRadius: 5,
      transform: [
        { translateY: fall.value },
        { rotate: `${rotate.value}deg` }
      ],
      zIndex: 1000,
    }));

    return <Animated.View style={style} />;
  };

  if (isCompleted) {
    return (
      <View style={styles.container}>
        {showConfetti && Array.from({ length: 50 }).map((_, i) => (
          <ConfettiPiece key={i} index={i} />
        ))}
        <SafeAreaView edges={['top']} style={{ backgroundColor: '#F8FAFC', zIndex: 10 }}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.replace('/calm')} style={styles.backButton}>
              <X size={24} color="#1A2151" />
            </TouchableOpacity>
            <Text style={{ fontSize: 24, fontWeight: '800', color: '#1A237E' }}>Completed</Text>
            <View style={{ width: 44 }} />
          </View>
        </SafeAreaView>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.centerContent}>
            <Animated.View entering={FadeIn.duration(600)} style={styles.completionCard}>
              <CheckCircle2 size={80} color="#0D9488" />
              <Text style={styles.completionTitle}>You completed a Gratitude Walk 🎉</Text>
              <Text style={styles.completionSub}>You earned +10 XP and kept your streak alive!</Text>
              
              <View style={styles.reflectionSection}>
                <Text style={styles.reflectionLabel}>What did you notice?</Text>
                <TextInput
                  style={styles.reflectionInput}
                  placeholder="I noticed the way the sunlight hit the leaves..."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={2}
                  value={reflection}
                  onChangeText={setReflection}
                />
              </View>

              <TouchableOpacity 
                style={[styles.finishBtn, isSaving && styles.disabledBtn]} 
                onPress={handleFinish}
                disabled={isSaving}
              >
                {isSaving ? <ActivityIndicator color="white" /> : <Text style={styles.finishBtnText}>Finish Activity</Text>}
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#F8FAFC', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ArrowLeft size={24} color="#1A2151" />
          </TouchableOpacity>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#1A237E' }}>Gratitude Walk</Text>
          <View style={styles.tagContainer}>
            <View style={styles.tag}>
              <Text style={styles.tagText}>3–5 min</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      {!isStarted ? (
        <View style={styles.startScreen}>
          <Image 
            source={{ uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/63bb9a7d0299943b66118315c3652288d8a963d1/walk.png' }} 
            style={styles.heroImage}
            resizeMode="contain"
          />
          <Text style={styles.description}>
            Step outside and connect with the world around you. This guided walk will help you find joy in the small things.
          </Text>


          <View style={styles.audioToggleContainer}>
            <View style={styles.audioToggleInfo}>
              <Volume2 size={20} color="#1A2151" />
              <Text style={styles.audioToggleText}>Play Mindfulness Audio</Text>
            </View>
            <Switch
              trackColor={{ false: "#E2E8F0", true: "#0D9488" }}
              thumbColor={isAudioEnabled ? "#FFFFFF" : "#F4F3F4"}
              onValueChange={setIsAudioEnabled}
              value={isAudioEnabled}
            />
          </View>

          <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
            <Text style={styles.startBtnText}>Start Walk</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.walkScreen}>
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <Animated.View style={[styles.progressBar, progressBarStyle]} />
          </View>

          <Animated.View 
            key={currentStep}
            entering={FadeIn.duration(400)}
            exiting={FadeOut.duration(400)}
            style={styles.promptCard}
          >
            <View style={styles.iconCircle}>
              {PROMPTS[currentStep].icon}
            </View>
            <Text style={styles.promptText}>
              {PROMPTS[currentStep].text}
            </Text>
            
            <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
              <Text style={styles.nextBtnText}>
                {currentStep === PROMPTS.length - 1 ? 'Finish' : 'Next'}
              </Text>
              <ChevronRight size={20} color="white" />
            </TouchableOpacity>
          </Animated.View>

          <Text style={styles.stepIndicator}>
            Step {currentStep + 1} of {PROMPTS.length}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  tag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  tagText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  soundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  startScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  heroImage: {
    width: width * 0.8,
    height: Dimensions.get('window').height * 0.3,
    marginBottom: 30,
  },

  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A2151',
    marginBottom: 16,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 20,
  },
  audioToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 20,
    width: '100%',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  audioToggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  audioToggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1A2151',
  },
  startBtn: {
    backgroundColor: '#1A2151',
    paddingHorizontal: 48,
    paddingVertical: 20,
    borderRadius: 30,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#1A2151',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  startBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  walkScreen: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  progressContainer: {
    width: '100%',
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    marginTop: 10,
    marginBottom: 60,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#0D9488',
  },
  promptCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 32,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  promptText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A2151',
    textAlign: 'center',
    lineHeight: 34,
    marginBottom: 40,
  },
  nextBtn: {
    backgroundColor: '#1A2151',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 24,
    gap: 8,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  stepIndicator: {
    marginTop: 24,
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
  },
  centerContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 0,
  },
  completionHeader: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    alignItems: 'flex-start',
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  completionCard: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 32,
    padding: 32,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  completionTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A2151',
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 8,
  },
  completionSub: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
  },
  reflectionSection: {
    width: '100%',
    marginBottom: 32,
  },
  reflectionLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A2151',
    marginBottom: 12,
  },
  reflectionInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    color: '#1A2151',
    height: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  finishBtn: {
    backgroundColor: '#0D9488',
    width: '100%',
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
  },
  finishBtnText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.6,
  }
});

export default GratitudeWalk;
