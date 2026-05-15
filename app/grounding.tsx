import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { 
  ArrowLeft, 
  CheckCircle2, 
  Eye, 
  Hand, 
  Ear, 
  Wind, 
  Utensils,
  Trophy,
  X
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  Layout
} from 'react-native-reanimated';
import { doc, updateDoc, getDoc, increment, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

const { width } = Dimensions.get('window');

const GROUNDING_STEPS = [
  { id: 0, count: 5, label: 'things you SEE', icon: Eye, sub: 'Look around and notice details' },
  { id: 1, count: 4, label: 'things you can TOUCH', icon: Hand, sub: 'Feel the texture of objects' },
  { id: 2, count: 3, label: 'things you can HEAR', icon: Ear, sub: 'Listen for distant or near sounds' },
  { id: 3, count: 2, label: 'things you can SMELL', icon: Wind, sub: 'Notice the scents in the air' },
  { id: 4, count: 1, label: 'thing you can TASTE', icon: Utensils, sub: 'Focus on a flavor or sensation' },
];

const GroundingScreen = () => {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSubSteps, setCompletedSubSteps] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [showBadge, setShowBadge] = useState(false);

  const stepData = GROUNDING_STEPS[currentStep];

  const handlePress = async () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    if (completedSubSteps + 1 < stepData.count) {
      setCompletedSubSteps(prev => prev + 1);
    } else {
      // Move to next major step
      if (currentStep < GROUNDING_STEPS.length - 1) {
        setCurrentStep(prev => prev + 1);
        setCompletedSubSteps(0);
      } else {
        // Activity Finished
        setIsFinished(true);
        await handleRewards();
        setTimeout(() => setShowBadge(true), 500);
      }
    }
  };

  const handleRewards = async () => {
    const user = auth.currentUser;
    if (!user) return;

    // STEP 1: Update XP in user_stats
    try {
      console.log("STEP 1: Updating XP for", user.uid);
      const userRef = doc(db, 'user_stats', user.uid);
      await updateDoc(userRef, {
        xp: increment(15),
        last_activity: new Date().toISOString()
      });
      console.log("STEP 1 Success");
    } catch (e) {
      console.error("STEP 1 Failure (XP Update):", e);
    }

    // STEP 2: Save Badge in user_achievements
    try {
      console.log("STEP 2: Saving Badge for", user.uid);
      const badgeRef = doc(db, 'user_achievements', `${user.uid}_centered`);
      await setDoc(badgeRef, {
        userId: user.uid,
        badgeName: 'Centered',
        earnedAt: new Date().toISOString()
      });
      console.log("STEP 2 Success");
    } catch (e) {
      console.error("STEP 2 Failure (Badge Save):", e);
    }
  };

  const progress = ((currentStep + (completedSubSteps / stepData.count)) / GROUNDING_STEPS.length) * 100;

  if (isFinished && showBadge) {
    return (
      <View style={styles.badgeContainer}>
        <Animated.View entering={FadeIn.duration(800)} style={styles.badgeCard}>
          <View style={styles.badgeIconBg}>
            <Trophy size={60} color="#A8C7FA" />
          </View>
          <Text style={styles.badgeTitle}>Centered</Text>
          <Text style={styles.badgeSub}>You have grounded yourself in the present moment.</Text>
          <Text style={styles.xpText}>+15 XP Earned</Text>
          
          <TouchableOpacity 
            style={styles.closeBtn} 
            onPress={() => router.replace('/calm')}
          >
            <Text style={styles.closeBtnText}>Return to Calm Space</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#001F3F', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <X size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Grounding</Text>
          <View style={{ width: 44 }} />
        </View>
      </SafeAreaView>

      {/* Progress Bar */}
      <View style={styles.progressArea}>
        <View style={styles.progressBarBg}>
          <Animated.View 
            style={[styles.progressBarFill, { width: `${progress}%` }]} 
            layout={Layout.springify()}
          />
        </View>
        <Text style={styles.stepIndicator}>Step {currentStep + 1} of 5</Text>
      </View>

      <View style={styles.content}>
        <Animated.View 
          key={currentStep}
          entering={SlideInRight.duration(500)}
          exiting={SlideOutLeft.duration(500)}
          style={styles.stepCard}
        >
          <View style={styles.iconCircle}>
            <stepData.icon size={40} color="#A8C7FA" />
          </View>
          
          <Text style={styles.mainLabel}>
            Identify <Text style={styles.highlight}>{stepData.count}</Text> {stepData.label}
          </Text>
          <Text style={styles.subLabel}>{stepData.sub}</Text>

          <View style={styles.subStepRow}>
            {Array.from({ length: stepData.count }).map((_, i) => (
              <View 
                key={i} 
                style={[
                  styles.subStepDot, 
                  i < completedSubSteps && styles.subStepDotActive
                ]} 
              />
            ))}
          </View>
        </Animated.View>

        <TouchableOpacity 
          activeOpacity={0.8}
          style={styles.actionButton}
          onPress={handlePress}
        >
          <View style={styles.buttonGlow} />
          <Text style={styles.buttonText}>I've found one</Text>
          <CheckCircle2 size={24} color="#001F3F" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001F3F',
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
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: '800',
  },
  progressArea: {
    paddingHorizontal: 30,
    marginTop: 20,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#A8C7FA',
  },
  stepIndicator: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  stepCard: {
    alignItems: 'center',
    marginBottom: 60,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(168, 199, 250, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(168, 199, 250, 0.3)',
  },
  mainLabel: {
    color: 'white',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  highlight: {
    color: '#A8C7FA',
    fontSize: 32,
  },
  subLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 16,
    marginTop: 12,
    textAlign: 'center',
  },
  subStepRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 40,
  },
  subStepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  subStepDotActive: {
    backgroundColor: '#A8C7FA',
    shadowColor: '#A8C7FA',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  actionButton: {
    width: '100%',
    height: 70,
    backgroundColor: '#A8C7FA',
    borderRadius: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    elevation: 10,
    shadowColor: '#A8C7FA',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  buttonGlow: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 35,
    backgroundColor: '#A8C7FA',
    opacity: 0.2,
    transform: [{ scale: 1.05 }],
  },
  buttonText: {
    color: '#001F3F',
    fontSize: 18,
    fontWeight: '800',
  },
  badgeContainer: {
    flex: 1,
    backgroundColor: '#001F3F',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  badgeCard: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 28,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  badgeIconBg: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(168, 199, 250, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  badgeTitle: {
    color: 'white',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 10,
  },
  badgeSub: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  xpText: {
    color: '#A8C7FA',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 40,
  },
  closeBtn: {
    width: '100%',
    height: 60,
    backgroundColor: '#A8C7FA',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: {
    color: '#001F3F',
    fontSize: 16,
    fontWeight: '800',
  }
});

export default GroundingScreen;
