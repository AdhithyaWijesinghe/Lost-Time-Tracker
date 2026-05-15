import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  StatusBar,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
  Extrapolate
} from 'react-native-reanimated';
import { ArrowLeft, Heart, Pause, Play, Wind, CheckCircle2 } from 'lucide-react-native';
import { Audio } from 'expo-av';
import { db, auth } from '../../firebaseConfig';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const { width, height } = Dimensions.get('window');

// Professional Color Palette
const COLORS = {
  deepBlue: '#1A237E',
  tealGreen: '#00897B',
  softTeal: '#B2DFDB',
  accentBlue: '#7B9AE8',
  white: '#FFFFFF',
  textMain: '#1C1C1E',
  textSub: '#475569',
  bgGradient: ['#F0FDFA', '#E0F2F1'] as const,
  inhale: ['#00897B', '#004D40'] as const,
  hold: ['#26A69A', '#00796B'] as const,
  exhale: ['#4DB6AC', '#00695C'] as const,
};

const AUDIO_URL = 'https://github.com/AdhithyaWijesinghe/lost-time-audio/raw/81d2bcdf55ec44db4bccf5252fcdd8b979538a28/music12.mp3';

const InstantCalmScreen = () => {
  const router = useRouter();
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [count, setCount] = useState(4);
  const [isActive, setIsActive] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [sessionSaved, setSessionSaved] = useState(false);

  const soundRef = useRef<Audio.Sound | null>(null);
  const scale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  // Audio Setup
  useEffect(() => {
    setupAudio();
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (soundRef.current) {
          soundRef.current.stopAsync();
          soundRef.current.unloadAsync();
        }
      };
    }, [])
  );


  const setupAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri: AUDIO_URL },
        { shouldPlay: false, isLooping: true, volume: 0.5 }
      );
      soundRef.current = sound;
    } catch (error) {
      console.error("Error loading audio:", error);
    }
  };

  const toggleAudio = async (play: boolean) => {
    if (!soundRef.current) return;
    if (play) {
      await soundRef.current.playAsync();
    } else {
      await soundRef.current.pauseAsync();
    }
  };

  // Breathing Logic
  useEffect(() => {
    if (!isActive) {
      scale.value = withTiming(1, { duration: 1000 });
      pulseOpacity.value = withTiming(0, { duration: 1000 });
      toggleAudio(false);
      return;
    }

    toggleAudio(true);
    pulseOpacity.value = withRepeat(
      withSequence(
        withTiming(0.15, { duration: 1000 }),
        withTiming(0.4, { duration: 1000 })
      ),
      -1,
      true
    );

    const interval = setInterval(() => {
      setCount((prev) => {
        if (prev === 1) {
          if (phase === 'Inhale') {
            setPhase('Hold');
            scale.value = withTiming(1.3, { duration: 4000 });
            return 4;
          } else if (phase === 'Hold') {
            setPhase('Exhale');
            scale.value = withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.ease) });
            return 4;
          } else {
            setPhase('Inhale');
            scale.value = withTiming(1.3, { duration: 4000, easing: Easing.inOut(Easing.ease) });
            return 4;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
    };
  }, [isActive, phase]);

  const saveSession = async () => {
    const user = auth.currentUser;
    if (!user || sessionSaved) return;

    try {
      await addDoc(collection(db, 'meditation_history'), {
        userId: user.uid,
        title: '4-4-4 Breathing',
        type: 'Breathing',
        mood: 'Calm',
        duration: 1, // Fixed 1 min for breathing
        completedAt: serverTimestamp(),
      });
      setSessionSaved(true);
      console.log("Breathing session saved to meditation_history");
    } catch (error) {
      console.error("Error saving breathing session:", error);
    }
  };

  const handleComplete = () => {
    setIsActive(false);
    setIsCompleted(true);
    saveSession();
  };

  const animatedCircleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const animatedPulseStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: scale.value * 1.25 }],
  }));

  const currentPhaseConfig = {
    Inhale: { text: 'Breathe In', colors: COLORS.inhale },
    Hold: { text: 'Hold', colors: COLORS.hold },
    Exhale: { text: 'Breathe Out', colors: COLORS.exhale },
  }[phase];

  return (
    <LinearGradient colors={COLORS.bgGradient} style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView edges={['top']} style={{ zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/calm')} style={styles.backButton}>
            <ArrowLeft size={22} color={COLORS.deepBlue} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Instant Calm</Text>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {!isCompleted ? (
            <>
              <View style={styles.breathingContainer}>
                <Animated.View style={[styles.pulseRing, animatedPulseStyle]}>
                  <LinearGradient
                    colors={currentPhaseConfig.colors}
                    style={StyleSheet.absoluteFill}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  />
                </Animated.View>

                <Animated.View style={[styles.mainCircle, animatedCircleStyle]}>
                  <LinearGradient
                    colors={currentPhaseConfig.colors}
                    style={styles.circleGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <Text style={styles.countText}>{isActive ? count : '4'}</Text>
                    <Text style={styles.phaseText}>{isActive ? currentPhaseConfig.text : 'Ready?'}</Text>
                  </LinearGradient>
                </Animated.View>
              </View>

              <View style={styles.controls}>
                {!isActive ? (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => setIsActive(true)}
                    activeOpacity={0.9}
                  >
                    <Wind size={24} color="white" />
                    <Text style={styles.primaryButtonText}>Start 4-4-4 Session</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.activeControls}>
                    <TouchableOpacity
                      style={styles.pauseButton}
                      onPress={() => setIsActive(false)}
                      activeOpacity={0.8}
                    >
                      <Pause size={24} color={COLORS.deepBlue} />
                      <Text style={styles.pauseButtonText}>Pause</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.completeButton}
                      onPress={handleComplete}
                      activeOpacity={0.8}
                    >
                      <CheckCircle2 size={24} color="white" />
                      <Text style={styles.completeButtonText}>Finish</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={styles.infoCard}>
                <Heart size={20} color={COLORS.tealGreen} fill={COLORS.tealGreen} />
                <Text style={styles.infoText}>
                  This technique helps regulate your nervous system and reduce stress instantly.
                </Text>
              </View>
            </>
          ) : (
            <View style={styles.completionContainer}>
              <View style={styles.successIconCircle}>
                <CheckCircle2 size={60} color={COLORS.tealGreen} />
              </View>
              <Text style={styles.completionTitle}>Well Done!</Text>
              <Text style={styles.completionSub}>You've successfully completed your breathing session. Your history has been updated.</Text>

              <TouchableOpacity
                style={styles.doneButton}
                onPress={() => router.push('/calm')}
              >
                <Text style={styles.doneButtonText}>Back to CalmScreen</Text>
              </TouchableOpacity>
            </View>
          )}
      </ScrollView>
    </LinearGradient>
  );
};

export default InstantCalmScreen;

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    marginBottom: 20,
    gap: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A237E',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  breathingContainer: {
    width: 300,
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 60,
  },
  mainCircle: {
    width: 260,
    height: 260,
    borderRadius: 130,
    shadowColor: COLORS.deepBlue,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  circleGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pulseRing: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    overflow: 'hidden',
  },
  countText: {
    fontSize: 84,
    fontWeight: '800',
    color: 'white',
  },
  phaseText: {
    fontSize: 22,
    fontWeight: '700',
    color: 'white',
    marginTop: -5,
    letterSpacing: 1,
  },
  controls: {
    width: '100%',
    marginBottom: 40,
  },
  primaryButton: {
    backgroundColor: COLORS.deepBlue,
    flexDirection: 'row',
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: COLORS.deepBlue,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
  activeControls: {
    flexDirection: 'row',
    gap: 12,
  },
  pauseButton: {
    flex: 1,
    backgroundColor: 'white',
    flexDirection: 'row',
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  pauseButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.deepBlue,
  },
  completeButton: {
    flex: 1,
    backgroundColor: COLORS.tealGreen,
    flexDirection: 'row',
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  infoCard: {
    backgroundColor: 'rgba(255,255,255,0.7)',
    padding: 20,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSub,
    lineHeight: 20,
    fontWeight: '500',
  },
  completionContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 40,
  },
  successIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F0FDFA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  completionTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.deepBlue,
    marginBottom: 12,
  },
  completionSub: {
    fontSize: 16,
    color: COLORS.textSub,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  doneButton: {
    backgroundColor: COLORS.deepBlue,
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 32,
  },
  doneButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
});