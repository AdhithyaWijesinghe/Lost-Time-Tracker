import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Platform,
  Dimensions,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Heart,
  Smile,
  Moon,
  AlertCircle,
  HelpCircle,
  ArrowLeft,
  ArrowRight,
  Wind,
  Sparkles,
  Music,
  PenTool,
  Anchor,
  Sun,
  Gamepad2,
  Lightbulb,
  Cloud,
  Grid,
  Database,
  Play
} from 'lucide-react-native';


import { auth } from '../firebaseConfig';
import { useUserProfile } from '../hooks/useUserProfile';

const { width } = Dimensions.get('window');
const HERO_CARD_HEIGHT = 240;

const COLORS = {
  deepBlue: '#1A237E',
  heroTeal: '#00897B',
  vibrantYellow: '#FBBF24',
  purple: '#7C3AED',
  softRed: '#EF4444',
  grey: '#64748B',
  white: '#FFFFFF',
  textMain: '#0F172A',
  textSub: '#475569',
  accent: '#7B9AE8',
  bg: '#F8FAFC',
};

const EMOTIONS = [
  { id: 'Sad', label: 'Sad', icon: AlertCircle, color: COLORS.grey },
  { id: 'Happy', label: 'Happy', icon: Smile, color: COLORS.vibrantYellow },
  { id: 'Tired', label: 'Tired', icon: Moon, color: COLORS.purple },
  { id: 'Anxiety', label: 'Anxiety', icon: AlertCircle, color: COLORS.heroTeal },
  { id: 'Other', label: 'Other', icon: HelpCircle, color: COLORS.grey },
];

const CalmScreen = () => {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const scrollRef = useRef<ScrollView>(null);
  const { userProfile } = useUserProfile();
  const [selectedMood, setSelectedMood] = useState('Anxiety');
  const displayName = userProfile?.name || auth.currentUser?.displayName || 'Friend';
  const firstName = displayName.split(' ')[0];

  const sectionPositions = useRef<{ [key: string]: number }>({});

  const scrollToSection = (id: string) => {
    if (id === 'Other') {
      scrollRef.current?.scrollToEnd({ animated: true });
    } else {
      const y = sectionPositions.current[id];
      if (y !== undefined) {
        scrollRef.current?.scrollTo({ y, animated: true });
      }
    }
  };

  const onSectionLayout = (id: string, y: number) => {
    sectionPositions.current[id] = y;
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#F8FAFC', zIndex: 10 }}>
        {/* HEADER SECTION */}
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 }}>
            <TouchableOpacity style={styles.iconCircle} onPress={() => navigation.goBack()}>
              <ArrowLeft size={22} color={COLORS.deepBlue} />
            </TouchableOpacity>
            <View style={styles.headerTitleGroup}>
              <Text style={styles.headerTitle}>Your Calm Space</Text>
              <Text style={styles.headerSubtitle}>Find peace in this moment.</Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO CARD */}
        <LinearGradient
          colors={[COLORS.heroTeal, COLORS.deepBlue]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroContentInside}>
            <View>
              <Text style={styles.heroGreeting}>Hi {firstName},</Text>
              <Text style={styles.heroSubTextMain}>Let the music soothe you</Text>
              <Text style={styles.heroSubTextSecondary}>Relaxation rhythms to bring comfort.</Text>
            </View>
            <TouchableOpacity 
              style={styles.playButtonSmall} 
              activeOpacity={0.8}
              onPress={() => router.push('/relaxation-rhythms')}
            >
              <Play size={14} color="white" fill="white" />
              <Text style={styles.playButtonTextSmall}>Let's Play</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>


        {/* MORE WAYS TO RELAX */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>More Ways to Relax</Text>
          <View style={styles.relaxRow}>
            <TouchableOpacity 
              style={[styles.relaxCard, { backgroundColor: '#EEF2FF' }]} 
              activeOpacity={0.8}
              onPress={() => router.push('/mindfulness-library')}
            >
              <Sparkles size={22} color="#6366F1" />
              <Text style={styles.relaxCardTitle}>Mindful Moments</Text>
              <Text style={styles.relaxCardSub}>Meditation Player</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.relaxCard, { backgroundColor: '#F0FDFA' }]} 
              activeOpacity={0.8}
              onPress={() => router.push('/(tabs)/instantcalm')}
            >

              <Wind size={22} color="#0D9488" />
              <Text style={styles.relaxCardTitle}>Take a Breath</Text>
              <Text style={styles.relaxCardSub}>4-4-4 Technique</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* EMOTIONS SELECTOR */}
        <View style={styles.feelingsContainer}>
          <Text style={styles.sectionLabel}>How are you feeling today?</Text>
          <View style={styles.emotionRow}>
            {EMOTIONS.slice(0, 3).map((emotion) => {
              const Icon = emotion.icon;
              return (
                <TouchableOpacity
                  key={emotion.id}
                  style={[
                    styles.emotionPill, 
                    { 
                      backgroundColor: emotion.color + '1A',
                      borderWidth: selectedMood === emotion.id ? 2 : 0,
                      borderColor: emotion.color
                    }
                  ]}
                  onPress={() => {
                    setSelectedMood(emotion.id);
                    scrollToSection(emotion.id);
                  }}
                >
                  <Icon size={16} color={emotion.color} />
                  <Text style={[styles.emotionPillText, { color: emotion.color }]}>{emotion.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={[styles.emotionRow, { marginTop: 12 }]}>
            {EMOTIONS.slice(3, 5).map((emotion) => {
              const Icon = emotion.icon;
              return (
                <TouchableOpacity
                  key={emotion.id}
                  style={[
                    styles.emotionPill, 
                    { 
                      backgroundColor: emotion.color + '1A',
                      borderWidth: selectedMood === emotion.id ? 2 : 0,
                      borderColor: emotion.color
                    }
                  ]}
                  onPress={() => {
                    setSelectedMood(emotion.id);
                    scrollToSection(emotion.id);
                  }}
                >
                  <Icon size={16} color={emotion.color} />
                  <Text style={[styles.emotionPillText, { color: emotion.color }]}>{emotion.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* ACTIVITY CATEGORIES (Recent Entries list removed) */}
        <View onLayout={(e) => onSectionLayout('Sad', e.nativeEvent.layout.y)} style={styles.categorySection}>
          <Text style={styles.categoryTitle}>Comfort for Sadness</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.squareActivityScroll}>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.grey + '1A' }]}
              onPress={() => router.push('/journal')}
            >
              <PenTool size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Journaling</Text>
                <Text style={styles.squareCardSub}>Release your thoughts</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.grey + '1A' }]}
              onPress={() => router.push('/gratitude_game')}
            >
              <Gamepad2 size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Gratitude Game</Text>
                <Text style={styles.squareCardSub}>Focus on positive vibes</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        <View onLayout={(e) => onSectionLayout('Happy', e.nativeEvent.layout.y)} style={styles.categorySection}>
          <Text style={styles.categoryTitle}>Joyful Mindfulness</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.squareActivityScroll}>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.vibrantYellow + '1A' }]}
              onPress={() => router.push({ pathname: '/gratitude_walk', params: { mood: selectedMood } })}
            >
              <Sun size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Gratitude Walk</Text>
                <Text style={styles.squareCardSub}>Nature's tiny wonders</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.vibrantYellow + '1A' }]}
              onPress={() => router.push('/glow-catch')}
            >
              <Lightbulb size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Glow Catch</Text>
                <Text style={styles.squareCardSub}>Tap the glow. Calm your mind.</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        <View onLayout={(e) => onSectionLayout('Tired', e.nativeEvent.layout.y)} style={styles.categorySection}>
          <Text style={styles.categoryTitle}>Rest & Recharge</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.squareActivityScroll}>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.purple + '1A' }]}
              onPress={() => router.push('/deep-sleep')}
            >
              <Music size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Deep Sleep</Text>
                <Text style={styles.squareCardSub}>Relax and drift into sleep</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.purple + '1A' }]}
              onPress={() => router.push('/brain-dump')}
            >
              <Cloud size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Brain Dump</Text>
                <Text style={styles.squareCardSub}>Mental decluttering</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        <View onLayout={(e) => onSectionLayout('Anxiety', e.nativeEvent.layout.y)} style={styles.categorySection}>
          <Text style={styles.categoryTitle}>Anxiety Activities</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.squareActivityScroll}>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.heroTeal + '1A' }]}
              onPress={() => router.push('/pattern-memory')}
            >
              <Grid size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Pattern Memory</Text>
                <Text style={styles.squareCardSub}>Sharp & focused mind</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.squareCard, { backgroundColor: COLORS.heroTeal + '1A' }]}
              onPress={() => router.push('/grounding')}
            >
              <Anchor size={20} color={COLORS.grey} />
              <View style={styles.squareCardText}>
                <Text style={styles.squareCardTitle}>Grounding</Text>
                <Text style={styles.squareCardSub}>5-4-3-2-1 Technique</Text>
              </View>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* SUPPORT SECTION */}
        <View style={styles.supportSection}>
          <View style={styles.supportCardSimple}>
            <View style={styles.supportHeaderRow}>
              <View style={styles.heartIconCircle}>
                <Heart size={20} color={COLORS.softRed} fill={COLORS.softRed} />
              </View>
              <Text style={styles.supportLabel}>Need Support?</Text>
            </View>
            <Text style={styles.supportSubText}>Our AI companion is here to listen to you 24/7.</Text>
            <TouchableOpacity 
              style={styles.supportButtonIndigo} 
              onPress={() => router.push({ pathname: '/(tabs)/chatbot', params: { source: 'support_card' } })}
            >

              <Text style={styles.supportButtonTextMain}>Talk to Chatbot</Text>
              <ArrowRight size={18} color="white" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 10 : 20,
    paddingBottom: 16,
    gap: 16,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  headerTitleGroup: { alignItems: 'flex-start' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.deepBlue },
  headerSubtitle: { fontSize: 12, color: COLORS.textSub, fontWeight: '500', marginTop: 2 },
  scrollContent: { paddingBottom: 40 },
  heroCard: {
    height: HERO_CARD_HEIGHT,
    marginHorizontal: 20,
    borderRadius: 32,
    marginTop: 8,
    padding: 24,
    justifyContent: 'center',
    elevation: 10,
    shadowColor: COLORS.deepBlue,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
  },
  heroContentInside: { gap: 20 },
  heroGreeting: { fontSize: 24, fontWeight: '800', color: 'white' },
  heroSubTextMain: { fontSize: 18, color: 'white', fontWeight: '600', marginTop: 4 },
  heroSubTextSecondary: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 6, lineHeight: 20 },
  playButtonSmall: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  playButtonTextSmall: { fontSize: 13, fontWeight: '700', color: 'white' },
  feelingsContainer: { marginTop: 32, paddingHorizontal: 20 },
  sectionLabel: { fontSize: 15, fontWeight: '600', color: COLORS.textSub, marginBottom: 16 },
  emotionRow: { flexDirection: 'row', justifyContent: 'flex-start', gap: 10 },
  emotionPill: { flexDirection: 'row', width: 105, height: 40, borderRadius: 20, alignItems: 'center', gap: 6, justifyContent: 'center' },
  emotionPillText: { fontSize: 14, fontWeight: '700' },
  sectionContainer: { marginTop: 34 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textMain, marginHorizontal: 20, marginBottom: 18 },
  relaxRow: { flexDirection: 'row', gap: 12, paddingHorizontal: 20 },
  relaxCard: { flex: 1, padding: 16, borderRadius: 28, justifyContent: 'center', height: 120, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 10 },
  relaxCardTitle: { fontSize: 14, fontWeight: '800', color: COLORS.textMain, marginTop: 10 },
  relaxCardSub: { fontSize: 11, color: COLORS.textSub, marginTop: 2 },
  categorySection: { marginTop: 30 },
  categoryTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textMain, marginHorizontal: 20, marginBottom: 14 },
  squareActivityScroll: { paddingLeft: 20, paddingRight: 8, gap: 16 },
  squareCard: { width: 160, height: 160, borderRadius: 28, padding: 20, justifyContent: 'space-between', elevation: 1, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.02, shadowRadius: 10 },
  squareCardText: { gap: 4 },
  squareCardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.textMain },
  squareCardSub: { fontSize: 13, color: COLORS.textSub, lineHeight: 18 },
  supportSection: { marginTop: 40, marginHorizontal: 20, marginBottom: 20 },
  supportCardSimple: { backgroundColor: 'white', padding: 24, borderRadius: 28, elevation: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.04, shadowRadius: 20 },
  supportHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  heartIconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF1F2', justifyContent: 'center', alignItems: 'center' },
  supportLabel: { fontSize: 17, fontWeight: '800', color: COLORS.textMain },
  supportSubText: { fontSize: 14, color: COLORS.textSub, lineHeight: 20, marginBottom: 20 },
  supportButtonIndigo: { backgroundColor: '#6366F1', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderRadius: 20 },
  supportButtonTextMain: { color: 'white', fontWeight: '700', fontSize: 15 },
});

export default CalmScreen;