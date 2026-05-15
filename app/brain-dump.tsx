import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, Send, Sparkles, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  runOnJS,
  withRepeat,
  FadeIn,
  FadeOut
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

const FloatingThought = ({ text, onComplete }: { text: string, onComplete: () => void }) => {
  const floatY = useSharedValue(height * 0.6);
  const floatX = useSharedValue(width / 2 - 40);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(1);
  const wobble = useSharedValue(0);

  useEffect(() => {
    // 1. Initial pop-in
    scale.value = withTiming(1, { duration: 500, easing: Easing.out(Easing.back()) });
    
    // 2. Wobble animation
    wobble.value = withRepeat(
      withTiming(20, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );

    // 3. Float upwards and fade
    floatY.value = withTiming(-100, { duration: 4000, easing: Easing.out(Easing.quad) }, (finished) => {
      if (finished) runOnJS(onComplete)();
    });
    opacity.value = withDelay(3000, withTiming(0, { duration: 1000 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    position: 'absolute',
    top: floatY.value,
    left: floatX.value + wobble.value,
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View style={[styles.orb, animatedStyle]}>
      <View style={styles.orbInner}>
        <Sparkles size={20} color="white" />
      </View>
    </Animated.View>
  );
};

const BrainDumpScreen = () => {
  const router = useRouter();
  const [thought, setThought] = useState('');
  const [activeThoughts, setActiveThoughts] = useState<{ id: number, text: string }[]>([]);
  const [clarityProgress, setClarityProgress] = useState(0);
  const [nextId, setNextId] = useState(0);

  const handleRelease = () => {
    if (!thought.trim()) return;

    // Add to animation queue
    const id = nextId;
    setActiveThoughts(prev => [...prev, { id, text: thought }]);
    setNextId(prev => prev + 1);
    
    // Update progress
    setClarityProgress(prev => Math.min(prev + 0.1, 1));
    
    // Clear input (privacy-first)
    setThought('');
    
    // Haptic feedback
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const removeThought = (id: number) => {
    setActiveThoughts(prev => prev.filter(t => t.id !== id));
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const progressStyle = useAnimatedStyle(() => ({
    width: withTiming(`${clarityProgress * 100}%`, { duration: 500 }),
  }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#F8FAFC', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <X size={28} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Brain Dump</Text>
          <View style={{ width: 44 }} />
        </View>
      </SafeAreaView>


      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressLabelRow}>
            <Text style={styles.progressLabel}>Mental Clarity</Text>
            <Text style={styles.progressValue}>{Math.round(clarityProgress * 100)}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <Animated.View style={[styles.progressBarFill, progressStyle]} />
          </View>
        </View>

        {/* Space for floating orbs */}
        <View style={styles.spaceArea}>
          {activeThoughts.map(t => (
            <FloatingThought 
              key={t.id} 
              text={t.text} 
              onComplete={() => removeThought(t.id)} 
            />
          ))}
        </View>

        {/* Input Area */}
        <View style={styles.inputCard}>
          <Text style={styles.inputLabel}>What's on your mind?</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Type a thought to release..."
            placeholderTextColor="#94A3B8"
            multiline
            value={thought}
            onChangeText={setThought}
            maxLength={140}
          />

          <TouchableOpacity 
            style={[styles.releaseBtn, !thought.trim() && styles.disabledBtn]} 
            onPress={handleRelease}
            disabled={!thought.trim()}
          >
            <Text style={styles.releaseBtnText}>Release to Space</Text>
            <Send size={18} color="white" />
          </TouchableOpacity>

        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC', // Light Slate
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
    backgroundColor: 'rgba(15, 23, 42, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#1A237E',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 0.5,
  },

  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  progressContainer: {
    marginTop: 20,
    marginBottom: 40,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  progressValue: {
    color: '#3B82F6',
    fontSize: 13,
    fontWeight: '700',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 4,
  },

  spaceArea: {
    flex: 1,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 24,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.05)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 4,
  },
  inputLabel: {
    color: '#0F172A',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  textInput: {
    color: '#0F172A',
    fontSize: 17,
    lineHeight: 24,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
  },

  releaseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#3B82F6',
    height: 56,
    borderRadius: 18,
  },
  releaseBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.3,
  },
  orb: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orbInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 2,
    borderColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 3,
  }

});

export default BrainDumpScreen;
