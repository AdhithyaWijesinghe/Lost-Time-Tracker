import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Wind } from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  runOnJS,
  withDelay,
} from 'react-native-reanimated';
import { db, auth } from '../firebaseConfig';
import { doc, updateDoc, increment, getDoc, setDoc, addDoc, collection, serverTimestamp, arrayUnion } from 'firebase/firestore';

const { width, height } = Dimensions.get('window');

const ORB_COLORS = ['#4ECDC4', '#A8C7FA', '#FFB6C1', '#C4B5FD', '#2DD4BF'];
const ORB_SIZE = 70;

const FloatingOrb = ({ index, isBreathing, onPop }: { index: number, isBreathing: boolean, onPop: () => void }) => {
  const posX = useSharedValue(Math.random() * (width - ORB_SIZE));
  const posY = useSharedValue(Math.random() * (height - 200) + 100);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1);
  const pulse = useSharedValue(1);

  const startFloating = () => {
    const nextX = Math.random() * (width - ORB_SIZE);
    const nextY = Math.random() * (height - 250) + 100;
    const duration = 4000 + Math.random() * 3000;

    posX.value = withTiming(nextX, { duration, easing: Easing.inOut(Easing.ease) });
    posY.value = withTiming(nextY, { duration, easing: Easing.inOut(Easing.ease) }, (finished) => {
      if (finished) runOnJS(startFloating)();
    });
  };

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 1000 });
    startFloating();
  }, []);

  useEffect(() => {
    if (isBreathing) {
      pulse.value = withRepeat(
        withTiming(1.3, { duration: 4000, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulse.value = withTiming(1);
    }
  }, [isBreathing]);

  const handlePress = () => {
    scale.value = withSequence(
      withTiming(0, { duration: 200 }),
      withTiming(1, { duration: 0 })
    );
    opacity.value = withSequence(
      withTiming(0, { duration: 200 }),
      withDelay(500, withTiming(1, { duration: 800 }))
    );
    // Move to new position after pop
    setTimeout(() => {
      posX.value = Math.random() * (width - ORB_SIZE);
      posY.value = Math.random() * (height - 250) + 100;
    }, 250);
    onPop();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    left: posX.value,
    top: posY.value,
    opacity: opacity.value,
    transform: [
      { scale: scale.value * pulse.value }
    ],
  }));

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      style={[styles.orbTouch]}
    >
      <Animated.View style={[styles.orb, { backgroundColor: ORB_COLORS[index % ORB_COLORS.length] }, animatedStyle]} />
    </TouchableOpacity>
  );
};

const GlowCatch = () => {
  const router = useRouter();
  const [isBreathing, setIsBreathing] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [sessionStartTime] = useState(Date.now());
  const [hasTriggeredStreak, setHasTriggeredStreak] = useState(false);




  const handlePop = () => {
    const newCount = tapCount + 1;
    setTapCount(newCount);

    // Check for XP (every 10 taps)
    if (newCount % 10 === 0) {
      updateXP(5);
    }

    // Check for Daily Streak (after 60s)
    if (!hasTriggeredStreak && Date.now() - sessionStartTime > 60000) {
      triggerStreak();
      setHasTriggeredStreak(true);
    }
  };

  const updateXP = async (amount: number) => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      const userRef = doc(db, 'user_stats', user.uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        // Initialize new user stats
        await setDoc(userRef, {
          xp: amount,
          level: 1,
          badges: [],
          total_glow_taps: 10,
          last_activity: serverTimestamp()
        });
        console.log(`Initialized stats and earned ${amount} XP!`);
      } else {
        // Update existing user stats
        await setDoc(userRef, {
          xp: increment(amount),
          total_glow_taps: increment(10)
        }, { merge: true });
        
        const totalTaps = (userSnap.data().total_glow_taps || 0) + 10;
        console.log(`Earned ${amount} XP! Total taps: ${totalTaps}`);

        // Cumulative badge check
        if (totalTaps >= 100) {
          const data = userSnap.data();
          if (!data?.badges?.includes('Calm Player')) {
            awardBadge('Calm Player');
          }
        }
      }
    } catch (e) {
      console.error("XP update error:", e);
    }
  };

  const triggerStreak = async () => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      const userRef = doc(db, 'user_stats', user.uid);
      const now = new Date();
      await setDoc(userRef, {
        last_activity: now,
        streak: increment(1)
      }, { merge: true });
      console.log("Daily streak updated!");
    } catch (e) {
      console.error("Streak update error:", e);
    }
  };

  const awardBadge = async (badgeName: string) => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      // Assuming 'user_achievements' collection or adding to 'badges' array in stats
      const userRef = doc(db, 'user_stats', user.uid);
      await setDoc(userRef, {
        badges: arrayUnion(badgeName)
      }, { merge: true });
      // Also add to achievements collection
      await addDoc(collection(db, 'user_achievements'), {
        userId: user.uid,
        badgeName: badgeName,
        awardedAt: serverTimestamp()
      });
      Alert.alert("Achievement Unlocked! 🏅", `You've earned the ${badgeName} badge!`);
    } catch (e) {
      console.error("Badge award error:", e);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: '#0F172A', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => {
              router.back();
            }}
            style={styles.backButton}
          >
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Glow Catch</Text>
          <View style={{ width: 44 }} />
        </View>
      </SafeAreaView>

      <View style={styles.gameArea}>
        <FloatingOrb index={0} isBreathing={isBreathing} onPop={handlePop} />
        <FloatingOrb index={1} isBreathing={isBreathing} onPop={handlePop} />
        <FloatingOrb index={2} isBreathing={isBreathing} onPop={handlePop} />
        <FloatingOrb index={3} isBreathing={isBreathing} onPop={handlePop} />
        <FloatingOrb index={4} isBreathing={isBreathing} onPop={handlePop} />

        <View style={styles.instructions}>
          <Text style={styles.instructionText}>Tap the glow. </Text>
          <Text style={styles.counterText}>{tapCount} Taps</Text>
        </View>
      </View>

      {/* Footer Controls */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.pulseBtn, isBreathing && styles.pulseBtnActive]}
          onPress={() => setIsBreathing(!isBreathing)}
        >
          <Wind size={20} color={isBreathing ? "white" : "#A8C7FA"} />
          <Text style={[styles.pulseBtnText, isBreathing && { color: 'white' }]}>
            {isBreathing ? 'Breathing Sync ON' : 'Breathing Sync OFF'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A', // Deep dark blue
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    zIndex: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  gameArea: {
    flex: 1,
    overflow: 'hidden',
  },
  orbTouch: {
    position: 'absolute',
    width: ORB_SIZE + 40,
    height: ORB_SIZE + 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orb: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    shadowColor: '#FFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 10,
  },
  instructions: {
    position: 'absolute',
    bottom: 120,
    width: '100%',
    alignItems: 'center',
  },
  instructionText: {
    color: '#94A3B8',
    fontSize: 18,
    fontWeight: '500',
    textAlign: 'center',
  },
  counterText: {
    color: '#A8C7FA',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 8,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  footer: {
    paddingHorizontal: 30,
    paddingBottom: 40,
    alignItems: 'center',
  },
  pulseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(168, 199, 250, 0.1)',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(168, 199, 250, 0.3)',
  },
  pulseBtnActive: {
    backgroundColor: '#0D9488',
    borderColor: '#0D9488',
  },
  pulseBtnText: {
    color: '#A8C7FA',
    fontSize: 15,
    fontWeight: '700',
  }
});

export default GlowCatch;
