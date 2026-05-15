import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Platform,
  StatusBar,
  Alert,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, RefreshCw, Trophy, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withDelay,
  Easing,
  interpolate,
  interpolateColor,
  runOnJS
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');
const GRID_SIZE = 3;
const TILE_MARGIN = 10;
const TILE_WIDTH = (width - 60 - (TILE_MARGIN * (GRID_SIZE - 1))) / GRID_SIZE;

const ICONS = [
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/canonbolt.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/captain%20america.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/ironman.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/mickeymouse.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/minione.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/pinkpanther.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/pooh.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/scoobydoo.png' },
  { uri: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/8af90e5317794102804c812fcb82d65e7b3fc3c8/sliwester.png' },
];




const GridTile = ({ index, isActive, isError, onPress, disabled }: { 
  index: number, 
  isActive: boolean, 
  isError: boolean,
  onPress: () => void,
  disabled: boolean
}) => {
  const scale = useSharedValue(1);
  const glow = useSharedValue(0);
  const errorPulse = useSharedValue(0);
  const imageScale = useSharedValue(0);

  useEffect(() => {
    if (isActive) {
      glow.value = withSequence(
        withTiming(1, { duration: 300 }),
        withTiming(0, { duration: 300 })
      );
      scale.value = withSequence(
        withTiming(1.1, { duration: 300 }),
        withTiming(1, { duration: 300 })
      );
      // Image Pop Effect
      imageScale.value = withSequence(
        withTiming(1, { duration: 300, easing: Easing.out(Easing.back()) }),
        withDelay(200, withTiming(0, { duration: 200 }))
      );
    }
  }, [isActive]);

  useEffect(() => {
    if (isError) {
      errorPulse.value = withSequence(
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 100 }),
        withTiming(1, { duration: 100 }),
        withTiming(0, { duration: 100 })
      );
    }
  }, [isError]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    backgroundColor: interpolateColor(
      errorPulse.value,
      [0, 1],
      [
        isActive ? '#008080' : 'rgba(255, 255, 255, 0.1)',
        '#EF4444'
      ]
    ) as any,
    borderColor: isActive ? '#008080' : 'rgba(255, 255, 255, 0.2)',
    shadowOpacity: glow.value * 0.8,
  }));

  const animatedImageStyle = useAnimatedStyle(() => ({
    transform: [{ scale: imageScale.value }],
    opacity: imageScale.value,
  }));

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => {
        scale.value = withSequence(withTiming(0.9, { duration: 100 }), withTiming(1, { duration: 100 }));
        imageScale.value = withSequence(withTiming(1, { duration: 200 }), withTiming(0, { duration: 200 }));
        onPress();
      }}
      disabled={disabled}
    >
      <Animated.View style={[styles.tile, animatedStyle]}>
        <Animated.Image 
          source={ICONS[index]} 
          style={[styles.tileImage, animatedImageStyle]} 
          resizeMode="contain"
        />
      </Animated.View>
    </TouchableOpacity>
  );
};

const PatternMemory = () => {
  const router = useRouter();
  const [sequence, setSequence] = useState<number[]>([]);
  const [userSequence, setUserSequence] = useState<number[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [errorIndex, setErrorIndex] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [gameState, setGameState] = useState<'idle' | 'showing' | 'input' | 'error'>('idle');

  const startNewGame = () => {
    setScore(0);
    generateNextRound([]);
  };

  const generateNextRound = (currentSeq: number[]) => {
    const nextStep = Math.floor(Math.random() * 9);
    const newSeq = [...currentSeq, nextStep];
    setSequence(newSeq);
    setUserSequence([]);
    playSequence(newSeq);
  };

  const playSequence = async (seq: number[]) => {
    setGameState('showing');
    for (let i = 0; i < seq.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 600));
      setActiveIndex(seq[i]);
      await new Promise(resolve => setTimeout(resolve, 600));
      setActiveIndex(null);
    }
    setGameState('input');
  };

  const handleTilePress = (index: number) => {
    if (gameState !== 'input') return;

    const nextExpected = sequence[userSequence.length];
    
    if (index === nextExpected) {
      // Correct
      const newUserSeq = [...userSequence, index];
      setUserSequence(newUserSeq);
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      if (newUserSeq.length === sequence.length) {
        // Round Complete
        setScore(prev => prev + 1);
        if (score + 1 > highScore) setHighScore(score + 1);
        setGameState('idle');
        setTimeout(() => generateNextRound(sequence), 1000);
      }
    } else {
      // Wrong
      setErrorIndex(index);
      setGameState('error');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      
      setTimeout(() => {
        setErrorIndex(null);
        Alert.alert("Game Over", `You reached a streak of ${score}!`, [
          { text: "Try Again", onPress: startNewGame }
        ]);
      }, 500);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#001F3F', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <X size={28} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Pattern Memory</Text>
          <TouchableOpacity style={styles.backButton} onPress={startNewGame}>
            <RefreshCw size={24} color="white" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={styles.content}>
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionText}>
            {gameState === 'idle' ? 'Press Start to begin' : 
             gameState === 'showing' ? 'Watch the pattern...' : 
             gameState === 'input' ? 'Repeat the sequence' : 'Try again!'}
          </Text>
        </View>

        {/* Scores moved below instructions */}
        <View style={styles.scoreRow}>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>STREAK</Text>
            <Text style={styles.scoreValue}>{score}</Text>
          </View>
          <View style={styles.scoreItem}>
            <Text style={styles.scoreLabel}>BEST</Text>
            <View style={styles.highScoreRow}>
              <Trophy size={14} color="#FBBF24" />
              <Text style={styles.scoreValue}>{highScore}</Text>
            </View>
          </View>
        </View>

        <View style={styles.grid}>
          {Array.from({ length: 9 }).map((_, i) => (
            <GridTile
              key={i}
              index={i}
              isActive={activeIndex === i}
              isError={errorIndex === i}
              onPress={() => handleTilePress(i)}
              disabled={gameState !== 'input'}
            />
          ))}
        </View>

        {gameState === 'idle' && (
          <TouchableOpacity style={styles.startBtn} onPress={startNewGame}>
            <Text style={styles.startBtnText}>Start Game</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#001F3F', // Deep Blue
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
    letterSpacing: 0.5,
  },
  scoreRow: {
    flexDirection: 'row',
    gap: 40,
    marginBottom: 20, // Reduced to pull grid up
  },
  scoreItem: {
    alignItems: 'center',
  },
  scoreLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  scoreValue: {
    color: 'white',
    fontSize: 18,
    fontWeight: '800',
  },
  highScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 20,
    paddingTop: 10, // Moved higher
  },
  instructionsContainer: {
    marginBottom: 5, 
  },
  instructionText: {
    color: '#008080', // Teal Green
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  grid: {
    width: width - 40,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    padding: 10,
  },
  tile: {
    width: TILE_WIDTH,
    height: TILE_WIDTH,
    margin: TILE_MARGIN / 2,
    borderRadius: 20,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)', // Glass effect
    shadowColor: '#008080',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 10,
    elevation: 5,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  tileImage: {
    width: '70%',
    height: '70%',
  },
  startBtn: {
    marginTop: 5,
    backgroundColor: '#008080',
    paddingHorizontal: 40,
    paddingVertical: 18,
    borderRadius: 25,
    elevation: 4,
  },
  startBtnText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '800',
  }
});

export default PatternMemory;
