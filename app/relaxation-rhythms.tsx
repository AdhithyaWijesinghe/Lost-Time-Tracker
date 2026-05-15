import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Platform,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { 
  ArrowLeft, 
  Play, 
  Pause, 
  Square, 
  Music,
  ChevronRight,
  Sparkles
} from 'lucide-react-native';
import { Audio } from 'expo-av';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const RELAXATION_TRACKS = [
  { id: '1', title: 'Drifting Seconds', subtitle: 'Gentle ambient flow', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Drifting%20Seconds.mp3' },
  { id: '2', title: 'Midnight Tide', subtitle: 'Deep ocean rhythms', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Midnight%20Tide.mp3' },
  { id: '3', title: 'The Quiet Echo', subtitle: 'Minimalist serenity', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/The%20Quiet%20Echo.mp3' },
  { id: '4', title: 'Still Horizon', subtitle: 'Steady atmospheric peace', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Still%20Horizon.mp3' },
  { id: '5', title: 'Azure Breathing', subtitle: 'Light melodic air', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Azure%20Breathing.mp3' },
  { id: '6', title: 'Deep Blue Descent', subtitle: 'Immersive calm dive', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Deep%20Blue%20Descent.mp3' },
  { id: '7', title: 'Slowing the Clock', subtitle: 'Paced relaxation', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Slowing%20the%20Clock.mp3' },
  { id: '8', title: 'Emerald Mist', subtitle: 'Ethereal forest vibes', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Emerald%20Mist.mp3' },
  { id: '9', title: 'Starlight Pulse', subtitle: 'Cosmic sleep rhythms', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Starlight%20Pulse.mp3' },
  { id: '10', title: 'The Gentle Pause', subtitle: 'Mindful momentary rest', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/The%20Gentle%20Pause.mp3' },
  { id: '11', title: 'Fluid Thoughts', subtitle: 'Continuous mental flow', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Fluid%20Thoughts.mp3' },
  { id: '12', title: 'Velvet Silence', subtitle: 'Soft, quiet textures', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Velvet%20Silence.mp3' },
  { id: '13', title: 'Infinite Calm', subtitle: 'Endless peaceful soundscape', url: 'https://github.com/AdhithyaWijesinghe/lost-time-collection/raw/c8c1227cc03ae95653d6bf9262e6a18f8d5de509/Infinite%20Calm.mp3' },
];

const RelaxationRhythmsScreen = () => {
  const router = useRouter();
  const [currentTrack, setCurrentTrack] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [loadingTrack, setLoadingTrack] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      // Any other cleanup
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


  const handleTrackPress = async (track: any) => {
    // Singleton Pattern: stop and unload current sound
    if (sound) {
      await sound.stopAsync();
      await sound.unloadAsync();
    }

    if (currentTrack === track.id && isPlaying) {
      setIsPlaying(false);
      setCurrentTrack(null);
      setSound(null);
      return;
    }

    setLoadingTrack(track.id);
    setCurrentTrack(track.id);

    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: track.url },
        { shouldPlay: true, isLooping: true }
      );
      setSound(newSound);
      setIsPlaying(true);
    } catch (error) {
      console.error("Error loading relaxation audio:", error);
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
          <View style={[styles.indexCircle, isActive && styles.activeCircle]}>
            <Text style={[styles.indexText, isActive && styles.activeText]}>{index + 1}</Text>
          </View>
          <View style={styles.trackInfo}>
            <Text style={[styles.trackTitle, isActive && styles.activeText]}>{item.title}</Text>
            <Text style={styles.trackSubtitle}>{item.subtitle}</Text>
          </View>
          <View style={styles.iconContainer}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#00897B" />
            ) : isActive && isPlaying ? (
              <Pause size={20} color="#00897B" fill="#00897B" />
            ) : (
              <Play size={20} color={isActive ? "#00897B" : "#94A3B8"} />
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
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#F8FAFC', zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#1A237E" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Relaxation Rhythms</Text>
            <Text style={styles.headerSubtitle}>Pure soundscapes for your calm space</Text>
          </View>
          <Sparkles size={24} color="#00897B" />
        </View>
      </SafeAreaView>

      {/* Track List */}
      <FlatList
        data={RELAXATION_TRACKS}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Persistent Player Bar */}
      {currentTrack && (
        <View style={styles.playerBar}>
          <View style={styles.playerInfo}>
            <Text style={styles.playerTitle} numberOfLines={1}>
              {RELAXATION_TRACKS.find(t => t.id === currentTrack)?.title}
            </Text>
            <Text style={styles.playerStatus}>Now Playing</Text>
          </View>
          <TouchableOpacity style={styles.mainPlayBtn} onPress={handlePlayPause}>
            {isPlaying ? (
              <Pause size={24} color="white" fill="white" />
            ) : (
              <Play size={24} color="white" fill="white" style={{ marginLeft: 4 }} />
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: '#F8FAFC',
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
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1A237E',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 2,
  },
  listContent: {
    paddingTop: 20,
    paddingBottom: 100,
  },
  trackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  activeTrackItem: {
    backgroundColor: '#E0F2F1',
  },
  indexCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  activeCircle: {
    backgroundColor: '#00897B',
  },
  indexText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  activeText: {
    color: '#00897B',
  },
  trackInfo: {
    flex: 1,
  },
  trackTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
  },
  trackSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  iconContainer: {
    width: 40,
    alignItems: 'flex-end',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 24,
  },
  playerBar: {
    position: 'absolute',
    bottom: 30,
    left: 20,
    right: 20,
    height: 70,
    backgroundColor: '#1A237E',
    borderRadius: 35,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  playerInfo: {
    flex: 1,
  },
  playerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  playerStatus: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  mainPlayBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#00897B',
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default RelaxationRhythmsScreen;
