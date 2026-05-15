import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Dimensions,
  Platform,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  Square, 
  Clock, 
  Volume2, 
  Moon,
  ChevronRight
} from 'lucide-react-native';
import { Audio } from 'expo-av';
import Animated, { FadeInUp } from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const AUDIO_BASE_URL = 'https://github.com/AdhithyaWijesinghe/lost-time-music/raw/3c262c63c32ad39178917c5d65f1705154dc7230/';

const SLEEP_TRACKS = [
  { id: '1', title: 'Midnight Mantle', subtitle: 'Deep cosmic drones for stillness', url: `${AUDIO_BASE_URL}Midnight%20Mantle.mp3` },
  { id: '2', title: 'Indigo Horizon', subtitle: 'Gentle atmospheric waves', url: `${AUDIO_BASE_URL}Indigo%20Horizon.mp3` },
  { id: '3', title: 'Velvet Stillness', subtitle: 'Minimalist ambient for rest', url: `${AUDIO_BASE_URL}Velvet%20Stillness.mp3` },
  { id: '4', title: 'Lunar Descent', subtitle: 'Soft descending melodies', url: `${AUDIO_BASE_URL}Lunar%20Descent.mp3` },
  { id: '5', title: 'Obscura Drift', subtitle: 'Atmospheric space drift', url: `${AUDIO_BASE_URL}Obscura%20Drift.mp3` },
  { id: '6', title: 'Dewdrop Echo', subtitle: 'Delicate nature resonances', url: `${AUDIO_BASE_URL}Dewdrop%20Echo.mp3` },
  { id: '7', title: 'Submerged Echoes', subtitle: 'Deep underwater tranquility', url: `${AUDIO_BASE_URL}Submerged%20Echoes.mp3` },
  { id: '8', title: 'Starlit Canopy', subtitle: 'Dreamy starlight textures', url: `${AUDIO_BASE_URL}Starlit%20Canopy.mp3` },
  { id: '9', title: 'Boreal Breath', subtitle: 'Crisp arctic air ambience', url: `${AUDIO_BASE_URL}Boreal%20Breath.mp3` },
  { id: '10', title: 'Ethereal Mist', subtitle: 'Soft clouded soundscapes', url: `${AUDIO_BASE_URL}Ethereal%20Mist.mp3` },
];


const DeepSleepScreen = () => {
  const router = useRouter();
  const [currentTrack, setCurrentTrack] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [loadingTrack, setLoadingTrack] = useState<string | null>(null);
  const [timer, setTimer] = useState<number | null>(null); // in minutes
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds
  
  const timerRef = useRef<any>(null);

  useEffect(() => {
    setupAudio();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (sound) {
          sound.stopAsync();
          sound.unloadAsync();
        }
      };
    }, [sound])
  );


  const setupAudio = async () => {
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
      });
    } catch (e) {
      console.log("Audio mode error:", e);
    }
  };

  useEffect(() => {
    if (timer !== null) {
      setTimeLeft(timer * 60);
      if (timerRef.current) clearInterval(timerRef.current);
      
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleStop();
            if (timerRef.current) clearInterval(timerRef.current);
            setTimer(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setTimeLeft(0);
    }
  }, [timer]);

  const handleTrackPress = async (track: any) => {
    if (currentTrack === track.id) {
      if (isPlaying) {
        await sound?.pauseAsync();
        setIsPlaying(false);
      } else {
        await sound?.playAsync();
        setIsPlaying(true);
      }
      return;
    }

    // New track
    if (sound) {
      await sound.unloadAsync();
    }

    setLoadingTrack(track.id);
    setCurrentTrack(track.id);

    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: track.url },
        { shouldPlay: true, isLooping: true, volume: 1.0 },
        null,
        true // downloadFirst: This fixes the -11828 error on iOS by downloading the file before playing
      );
      setSound(newSound);
      setIsPlaying(true);
    } catch (error) {
      console.error("Error loading audio:", error);
    } finally {
      setLoadingTrack(null);
    }
  };

  const handlePlayPause = async () => {
    if (!sound) return;
    if (isPlaying) {
      await sound.pauseAsync();
    } else {
      await sound.playAsync();
    }
    setIsPlaying(!isPlaying);
  };

  const handleStop = async () => {
    if (sound) {
      await sound.stopAsync();
      setIsPlaying(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const renderItem = ({ item, index }: { item: any, index: number }) => {
    const isActive = currentTrack === item.id;
    const isLoading = loadingTrack === item.id;

    return (
      <Animated.View entering={FadeInUp.delay(index * 50).duration(400)}>
        <TouchableOpacity 
          style={[styles.trackItem, isActive && styles.activeTrackItem]}
          onPress={() => handleTrackPress(item)}
          activeOpacity={0.7}
        >
          <View style={styles.trackInfo}>
            <Text style={[styles.trackTitle, isActive && styles.activeText]}>{item.title}</Text>
            <Text style={styles.trackSubtitle}>{item.subtitle}</Text>
          </View>
          <View style={styles.iconContainer}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#0D9488" />
            ) : isActive && isPlaying ? (
              <Pause size={20} color="#0D9488" fill="#0D9488" />
            ) : (
              <Play size={20} color={isActive ? "#0D9488" : "#94A3B8"} />
            )}
          </View>

        </TouchableOpacity>
        <View style={styles.divider} />
      </Animated.View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#F9FAFB', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#1F2937" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.title}>Deep Sleep</Text>
            <Text style={styles.subtitle}>Relax and drift into sleep</Text>
          </View>
          <Moon size={24} color="#0D9488" />
        </View>
      </SafeAreaView>


      {/* Track List */}
      <FlatList
        data={SLEEP_TRACKS}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom Controls */}
      <View style={styles.controlsSection}>
        {currentTrack && (
          <View style={styles.nowPlayingInfo}>
            <Text style={styles.nowPlayingLabel}>Now Playing:</Text>
            <Text style={styles.nowPlayingTitle}>{SLEEP_TRACKS.find(t => t.id === currentTrack)?.title}</Text>
          </View>
        )}

        <View style={styles.mainControls}>
          <TouchableOpacity 
            style={[styles.controlBtn, !sound && styles.disabledBtn]} 
            onPress={handleStop}
            disabled={!sound}
          >
            <Square size={24} color={sound ? "#1F2937" : "#CBD5E1"} fill={sound ? "#1F2937" : "#CBD5E1"} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.playPauseBtn} 
            onPress={handlePlayPause}
            disabled={!sound}
          >
            {isPlaying ? (
              <Pause size={32} color="white" fill="white" />
            ) : (
              <Play size={32} color="white" fill="white" style={{ marginLeft: 4 }} />
            )}
          </TouchableOpacity>

          <View style={styles.timerDisplay}>
            {timer !== null && (
              <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
            )}
            <Clock size={24} color="#64748B" />
          </View>
        </View>

        {/* Timer Options */}
        <View style={styles.timerOptions}>
          {[10, 20, 30].map((t) => (
            <TouchableOpacity 
              key={t}
              style={[styles.timerBtn, timer === t && styles.activeTimerBtn]}
              onPress={() => setTimer(timer === t ? null : t)}
            >
              <Text style={[styles.timerBtnText, timer === t && styles.activeTimerBtnText]}>{t} min</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB', // Soft neutral background
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#F9FAFB',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A237E',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 0, // NO margin for full width list look
    paddingBottom: 200,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#F9FAFB',
  },
  activeTrackItem: {
    backgroundColor: '#F0FDF4', // Very soft teal highlight
  },

  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
  },
  activeText: {
    color: '#0D9488',
  },

  trackSubtitle: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
  iconContainer: {
    width: 40,
    alignItems: 'flex-end',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 24,
  },
  controlsSection: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'white',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 30,
    paddingTop: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
  },
  nowPlayingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    justifyContent: 'center',
  },
  nowPlayingLabel: {
    fontSize: 12,
    color: '#9CA3AF',
    marginRight: 6,
  },
  nowPlayingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0D9488',
  },

  mainControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  controlBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  playPauseBtn: {
    width: 74,
    height: 74,
    borderRadius: 37,
    backgroundColor: '#0D9488',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#0D9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },

  timerDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 80,
    justifyContent: 'flex-end',
    gap: 8,
  },
  timerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0D9488',
    fontVariant: ['tabular-nums'],
  },

  timerOptions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  timerBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  activeTimerBtn: {
    backgroundColor: '#F0FDF4',
    borderColor: '#0D9488',
  },

  timerBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeTimerBtnText: {
    color: '#0D9488',
  },

  disabledBtn: {
    opacity: 0.5,
  }
});

export default DeepSleepScreen;
