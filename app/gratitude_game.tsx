import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  ImageBackground
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useRouter } from 'expo-router';
import { ArrowLeft, Send, Sparkles, Droplets, Waves, Sprout, Leaf, Flower } from 'lucide-react-native';
import { auth, db } from '../firebaseConfig';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  onSnapshot, 
  serverTimestamp, 
  Timestamp, 
  orderBy,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  increment
} from 'firebase/firestore';


import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withDelay,
  withTiming
} from 'react-native-reanimated';

const { width } = Dimensions.get('window');

const COLORS = {
  white: '#FFFFFF',
  deepBlue: '#1A2151',
  softGrey: '#F1F5F9',
  tealGreen: '#0D9488',
  textSub: '#475569',
  border: '#E2E8F0',
  accent: '#2DD4BF',
};

const GratitudeGame = () => {
  const router = useRouter();
  const [inputs, setInputs] = useState(['', '', '']);
  const [weeklyCount, setWeeklyCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);


  const scale = useSharedValue(1);
  const successOpacity = useSharedValue(0);

  const getStartOfWeek = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  useEffect(() => {
    let unsubscribeSnap: () => void;
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        // 1. Fetch total sessionCount from user profile
        const userDocRef = doc(db, 'users', user.uid);
        getDoc(userDocRef).then((docSnap) => {
          if (docSnap.exists()) {
            setSessionCount(docSnap.data().sessionCount || 0);
          }
        });



        // 2. Fetch weekly garden entries
        const startOfWeek = getStartOfWeek();

        const q = query(
          collection(db, 'gratitude_garden'),
          where('userId', '==', user.uid),
          where('createdAt', '>=', Timestamp.fromDate(startOfWeek)),
          orderBy('createdAt', 'desc')
        );
        unsubscribeSnap = onSnapshot(q, 
          (snap) => {
            setWeeklyCount(snap.size);
            setLoading(false);
          },
          (error) => {
            console.error("GARDEN FETCH ERROR:", error.message);
            setLoading(false);
          }
        );
      } catch (err) {
        setLoading(false);
      }
    });
    return () => {
      if (unsubscribeAuth) unsubscribeAuth();
      if (unsubscribeSnap) unsubscribeSnap();
    };
  }, []);

  const handleInputChange = (text: string, index: number) => {
    const newInputs = [...inputs];
    newInputs[index] = text;
    setInputs(newInputs);
  };

  const handleSave = async () => {
    if (inputs.some(i => i.trim() === '')) {
      Alert.alert("Hold on", "Please share 3 things you are grateful for.");
      return;
    }
    const user = auth.currentUser;
    if (!user) return;
    setSaving(true);
    try {
      // 1. Save entry to garden collection
      await addDoc(collection(db, 'gratitude_garden'), {
        userId: user.uid,
        items: inputs,
        createdAt: serverTimestamp(),
      });

      // 2. Logic for Seasonal Reset (12-day cycle)
      const nextCount = sessionCount + 1;
      let finalCount = nextCount;
      let isSeasonEnd = false;

      if (nextCount > 12) {
        finalCount = 0;
        isSeasonEnd = true;
      }

      const userDocRef = doc(db, 'users', user.uid);
      const updateData: any = {
        sessionCount: finalCount
      };

      if (isSeasonEnd) {
        updateData.fullBloomCount = increment(1);
      }

      await setDoc(userDocRef, updateData, { merge: true });

      
      setSessionCount(finalCount);

      if (isSeasonEnd) {
        Alert.alert(
          "Season Complete! 🌟",
          "Your garden has fully bloomed! Restarting for a new season.",
          [{ text: "Continue", onPress: () => {} }]
        );
      }

      setShowSuccess(true);
      setInputs(['', '', '']);


      successOpacity.value = withSequence(
        withTiming(1, { duration: 300 }),
        withDelay(2000, withTiming(0, { duration: 500 }))
      );
      scale.value = withSequence(withSpring(1.3), withSpring(1));
      setTimeout(() => setShowSuccess(false), 2500);
    } catch (error) {
      Alert.alert("Error", "Could not water your garden.");
    } finally {
      setSaving(false);
    }
  };


  const getGrowthStage = () => {
    if (sessionCount <= 2) return 1;
    if (sessionCount <= 5) return 2;
    if (sessionCount <= 8) return 3;
    if (sessionCount <= 11) return 4;
    return 5;
  };


  const stage = getGrowthStage();

  const getStageTitle = () => {
    switch (stage) {
      case 1: return "Seed Planted";
      case 2: return "New Branches";
      case 3: return "Leafy Growth";
      case 4: return "In Full Bloom";
      case 5: return "Bountiful Harvest";
      default: return "Seed Planted";
    }
  };

  // Positions for flowers and nuts (relative to container)
  const FLOWER_POSITIONS = [
    { top: '30%', left: '25%' },
    { top: '20%', left: '45%' },
    { top: '28%', left: '65%' },
    { top: '45%', left: '35%' },
    { top: '42%', left: '55%' },
  ];

  const NUT_POSITIONS = [
    { top: '55%', left: '30%' },
    { top: '50%', left: '50%' },
    { top: '58%', left: '60%' },
    { top: '48%', left: '20%' },
    { top: '45%', left: '70%' },
  ];

  const renderVisual = () => {
    // 1. DYNAMIC ASSET MAPPING (Using Raw GitHub Links to prevent local require crashes)
    const BASE_URL = 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/5a4493f4f33e102eb5f4c3b88631e775c64277f1';
    
    const ASSET_URIS = {
      1: `${BASE_URL}/planted_seed.png`,
      2: `${BASE_URL}/new_branches.png`,
      3: `${BASE_URL}/leafy_tree.png`,
      flower: `${BASE_URL}/blooming_flower.png`,
      nut: `${BASE_URL}/nut_fruit.png`,
    };

    return (
      <View style={styles.gardenContainer}>

        {stage <= 3 ? (
          <Image 
            source={{ uri: ASSET_URIS[stage as 1|2|3] }} 
            style={styles.mainPlantImage} 
            resizeMode="contain" 
          />
        ) : (
          <ImageBackground 
            source={{ uri: ASSET_URIS[3] }} 
            style={styles.mainPlantImage}
            resizeMode="contain"
          >
            {/* Stage 4: Flowers Overlay */}
            {stage >= 4 && FLOWER_POSITIONS.map((pos, i) => (
              <Animated.Image 
                key={`flower-${i}`}
                source={{ uri: ASSET_URIS.flower }}
                style={[styles.overlayAsset, pos as any, { transform: [{ scale: 0.15 }] }]}
              />
            ))}

            {/* Stage 5: Nuts Overlay */}
            {stage >= 5 && NUT_POSITIONS.map((pos, i) => (
              <Animated.Image 
                key={`nut-${i}`}
                source={{ uri: ASSET_URIS.nut }}
                style={[styles.overlayAsset, pos as any, { transform: [{ scale: 0.15 }] }]}
              />
            ))}
          </ImageBackground>
        )}
      </View>
    );
  };









  const animatedPlantStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const successStyle = useAnimatedStyle(() => ({
    opacity: successOpacity.value,
  }));

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.tealGreen} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white, zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.push('/calm')}>
            <ArrowLeft size={24} color={COLORS.deepBlue} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Gratitude Garden</Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>



      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          <View style={styles.visualSection}>
            <Animated.View style={[styles.imageWrapper, animatedPlantStyle]}>
              {renderVisual()}
            </Animated.View>

            <View style={styles.stageIndicator}>
              <Waves size={16} color={COLORS.deepBlue} />
              <Text style={styles.stageText}>{getStageTitle()}</Text>
            </View>

            <Text style={styles.progressText}>{weeklyCount} blessings this week</Text>
          </View>

          <Animated.View style={[styles.successOverlay, successStyle]} pointerEvents="none">
            <Sparkles size={80} color={COLORS.tealGreen} />
            <Text style={styles.successMsg}>Garden Nourished!</Text>
          </Animated.View>

          <View style={styles.formSection}>
            <Text style={styles.prompt}>Nourish your garden with 3 blessings:</Text>
            {inputs.map((input, index) => (
              <View key={index} style={styles.inputBox}>
                <View style={styles.dot}><Text style={styles.dotText}>{index + 1}</Text></View>
                <TextInput
                  style={styles.textInput}
                  placeholder="I am grateful for..."
                  placeholderTextColor={COLORS.textSub}
                  value={input}
                  onChangeText={(text) => handleInputChange(text, index)}
                  editable={!saving && !showSuccess}
                />
              </View>
            ))}

            <TouchableOpacity
              style={[styles.btn, (inputs.some(i => i.trim() === '') || saving) && styles.btnDisabled]}
              onPress={handleSave}
              disabled={saving || showSuccess}
            >
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Text style={styles.btnText}>Water Garden</Text>
                  <Droplets size={18} color="white" />
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.guideCard}>
            <Droplets size={20} color={COLORS.tealGreen} />
            <Text style={styles.guideText}>
              Every entry helps your garden bloom. Consistency is the water of the soul.
            </Text>
          </View>

          {/* DEV TESTING BUTTON - REMOVE BEFORE PRODUCTION */}
          <TouchableOpacity 
            style={styles.devButton} 
            onPress={async () => {
              const user = auth.currentUser;
              if (!user) return;
              const userDocRef = doc(db, 'users', user.uid);
              await setDoc(userDocRef, { sessionCount: increment(3) }, { merge: true });
              setSessionCount(prev => prev + 3);
            }}
          >
            <Text style={styles.devButtonText}>Dev: Grow Garden (+3)</Text>
          </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.softGrey, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.deepBlue, letterSpacing: 0.5 },
  scrollContent: { padding: 24, paddingBottom: 60 },


  visualSection: { alignItems: 'center', marginBottom: 40 },
  imageWrapper: { 
    width: width * 0.7, 
    height: width * 0.7, 
    justifyContent: 'center', 
    alignItems: 'center',
  },
  stageIndicator: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8, 
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    borderRadius: 30, 
    marginTop: 40, // Fixed overlap: moved below image
  },

  stageText: { color: COLORS.deepBlue, fontWeight: '700', fontSize: 15 },

  progressText: { color: COLORS.textSub, marginTop: 20, fontSize: 14, fontWeight: '600' },
  formSection: { gap: 16 },
  prompt: { color: COLORS.deepBlue, fontSize: 18, fontWeight: '700', marginBottom: 8 },
  inputBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.softGrey, borderRadius: 20, paddingHorizontal: 16, height: 64, borderWidth: 1, borderColor: COLORS.border },
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.deepBlue, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  dotText: { color: 'white', fontWeight: '800', fontSize: 14 },
  textInput: { flex: 1, color: COLORS.deepBlue, fontSize: 16, fontWeight: '500' },
  btn: { backgroundColor: COLORS.tealGreen, flexDirection: 'row', height: 65, borderRadius: 24, justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 10, elevation: 4 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: 'white', fontSize: 18, fontWeight: '800' },
  successOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', zIndex: 10, backgroundColor: 'rgba(255, 255, 255, 0.9)' },
  successMsg: { color: COLORS.tealGreen, fontSize: 28, fontWeight: '900', marginTop: 20 },
  guideCard: { flexDirection: 'row', backgroundColor: COLORS.softGrey, padding: 24, borderRadius: 24, marginTop: 32, gap: 16, alignItems: 'center', borderStyle: 'dashed', borderWidth: 1, borderColor: COLORS.border },
  guideText: { flex: 1, color: COLORS.textSub, fontSize: 14, lineHeight: 22 },
  gardenContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainPlantImage: {
    width: '100%',
    height: '100%',
  },
  overlayAsset: {
    position: 'absolute',
    width: 100, // Large base size to allow for scale down
    height: 100,
  },
  fallbackCircle: {
    width: 200,
    height: 200,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  devButton: {
    marginTop: 20,
    padding: 12,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EF4444',
    alignItems: 'center',
  },
  devButtonText: {
    color: '#B91C1C',
    fontWeight: 'bold',
    fontSize: 12,
  },
});




export default GratitudeGame;

