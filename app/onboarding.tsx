import React, { useState, useRef } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Dimensions,
    FlatList,
    Platform,
    StatusBar,
    TextInput,
    KeyboardAvoidingView,
    Alert,
    Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { globalStyles } from '../constants/globalStyles';
import Slider from '@react-native-community/slider';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    Target,
    Clock,
    Plus,
    Trash2,
    CheckCircle2
} from 'lucide-react-native';

const { width, height } = Dimensions.get('window');

// ─── Colors ───
const C = {
    bg: '#F9FCFF',
    white: '#FFFFFF',
    deepBlue: '#1A237E',
    teal: '#0D9488',
    textMain: '#1F2937',
    textSec: '#6B7280',
    border: '#E5E7EB',
    lightGray: '#F3F4F6',
    blue: '#93C5FD',
    green: '#86EFAC',
    purple: '#A78BFA',
    purpleLight: '#C4B5FD',
    danger: '#EF4444',
    dangerBg: '#FEE2E2',
    success: '#10B981',
};

// ─── Pages Content ───
const ONBOARDING_PAGES = [
    {
        id: '1',
        type: 'branding',
        title: 'Lost Time Tracker',
        subtext: 'Your journey to a mindful digital life begins here.',
        image: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/f0512e16a388f3808ebc76a4db335e2010a18f3e/page1.png'
    },
    {
        id: '2',
        type: 'motivation',
        title: 'Reclaim Your Focus',
        subtext: 'Identify where your time goes and turn wasted hours into productive achievements.',
        image: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/f0512e16a388f3808ebc76a4db335e2010a18f3e/page2.png'
    },
    {
        id: '3',
        type: 'motivation',
        title: 'Stay Balanced',
        subtext: 'Gentle reminders help you maintain emotional wellbeing while reaching your daily targets.',
        image: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/7474505a2e7ebcbb3b0547e83a2c77b368d54791/Page%203.png'
    },
    {
        id: '4',
        type: 'motivation',
        title: 'Privacy First',
        subtext: 'Your data stays secure and private. We respect your journey and your information.',
        image: 'https://raw.githubusercontent.com/AdhithyaWijesinghe/lost-time-images/7474505a2e7ebcbb3b0547e83a2c77b368d54791/Page%204.png'
    },
    {
        id: '5',
        type: 'goals',
        title: 'Set Your Initial Goals',
        subtext: 'You can always change these later.'
    }
];

export default function OnboardingScreen() {
    const router = useRouter();
    const flatListRef = useRef<FlatList>(null);
    const [currentIndex, setCurrentIndex] = useState(0);

    // Goal States (Decoupled)
    const [productiveTime, setProductiveTime] = useState(2);
    const [screenLimit, setScreenLimit] = useState(4);
    
    // Custom Goals
    const [customGoals, setCustomGoals] = useState<{id: string, title: string}[]>([]);
    const [newGoalTitle, setNewGoalTitle] = useState('');

    // Handlers
    const handleNext = async () => {
        if (currentIndex < ONBOARDING_PAGES.length - 1) {
            flatListRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
        } else {
            // Save to AsyncStorage
            try {
                const goalsPayload = {
                    productiveTime,
                    screenLimit,
                    customGoals
                };
                await AsyncStorage.setItem('pending_onboarding_goals', JSON.stringify(goalsPayload));
                await AsyncStorage.setItem('has_seen_onboarding', 'true');
                
                // Navigate to Signup
                router.replace('/signup');
            } catch (e) {
                console.error("Failed to save onboarding goals locally", e);
                router.replace('/signup');
            }
        }
    };

    const handleAddCustomGoal = () => {
        const title = newGoalTitle.trim();
        if (!title) return;
        
        const newGoal = {
            id: Date.now().toString(),
            title
        };
        setCustomGoals([newGoal, ...customGoals]);
        setNewGoalTitle('');
    };

    const handleDeleteGoal = (id: string) => {
        setCustomGoals(customGoals.filter(g => g.id !== id));
    };

    const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
        if (viewableItems[0]) {
            setCurrentIndex(viewableItems[0].index);
        }
    }).current;

    // ─── Render Page ───
    const renderItem = ({ item, index }: { item: any, index: number }) => {
        if (item.type === 'goals') {
            return (
                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.page}>
                    <View style={styles.goalPageContent}>
                        <Text style={[globalStyles.mainTitle, { marginBottom: 16 }]}>{item.title}</Text>
                        <Text style={styles.pageSubtext}>{item.subtext}</Text>

                        {/* Fixed Goal: Productive Time */}
                        <View style={styles.goalCard}>
                            <View style={styles.goalHeader}>
                                <View style={[styles.iconBox, { backgroundColor: C.blue }]}>  
                                    <Target size={20} color={C.white} />
                                </View>
                                <View style={styles.goalTextWrap}>
                                    <Text style={styles.cardTitle}>Daily Productive Time</Text>
                                    <Text style={styles.cardSub}>Hours you'd like to focus</Text>
                                </View>
                            </View>
                            <View style={styles.sliderRow}>
                                <Slider
                                    style={styles.slider}
                                    minimumValue={0}
                                    maximumValue={12}
                                    step={1}
                                    value={productiveTime}
                                    onValueChange={setProductiveTime}
                                    minimumTrackTintColor={C.blue}
                                    maximumTrackTintColor={C.lightGray}
                                    thumbTintColor={C.blue}
                                />
                                <View style={[styles.valBadge, { backgroundColor: C.blue + '33' }]}>
                                    <Text style={styles.valBadgeText}>{productiveTime}h</Text>
                                </View>
                            </View>
                        </View>

                        {/* Fixed Goal: Screen Time Limit */}
                        <View style={styles.goalCard}>
                            <View style={styles.goalHeader}>
                                <View style={[styles.iconBox, { backgroundColor: C.teal }]}>
                                    <Clock size={20} color={C.white} />
                                </View>
                                <View style={styles.goalTextWrap}>
                                    <Text style={styles.cardTitle}>Screen Time Limit</Text>
                                    <Text style={styles.cardSub}>Maximum hours per day</Text>
                                </View>
                            </View>
                            <View style={styles.sliderRow}>
                                <Slider
                                    style={styles.slider}
                                    minimumValue={0}
                                    maximumValue={24}
                                    step={1}
                                    value={screenLimit}
                                    onValueChange={setScreenLimit}
                                    minimumTrackTintColor={C.teal}
                                    maximumTrackTintColor={C.lightGray}
                                    thumbTintColor={C.teal}
                                />
                                <View style={[styles.valBadge, { backgroundColor: C.teal + '33' }]}>
                                    <Text style={styles.valBadgeText}>{screenLimit}h</Text>
                                </View>
                            </View>
                        </View>

                        {/* Custom Goals */}
                        <Text style={styles.sectionTitle}>My Custom Goals</Text>
                        <View style={styles.inputRow}>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Read for 30 mins"
                                value={newGoalTitle}
                                onChangeText={setNewGoalTitle}
                                placeholderTextColor={C.textSec}
                                returnKeyType="done"
                                onSubmitEditing={handleAddCustomGoal}
                            />
                            <TouchableOpacity style={styles.addBtn} onPress={handleAddCustomGoal} activeOpacity={0.8}>
                                <LinearGradient colors={['#1D2B8A', '#131C5E']} style={styles.addBtnGrad}>
                                    <Plus size={24} color={C.white} />
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>

                        <View style={{ flex: 1 }}>
                            <FlatList 
                                data={customGoals}
                                keyExtractor={item => item.id}
                                renderItem={({item}) => (
                                    <View style={styles.customGoalCard}>
                                        <View style={styles.customGoalRow}>
                                            <CheckCircle2 size={18} color={'#1D2B8A'} />
                                            <Text style={styles.customGoalTitle}>{item.title}</Text>
                                            <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteGoal(item.id)}>
                                                <Trash2 size={16} color={C.danger} />
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}
                                ListEmptyComponent={
                                    <Text style={styles.emptyText}>No custom goals yet.</Text>
                                }
                            />
                        </View>
                    </View>
                </KeyboardAvoidingView>
            );
        }

        return (
            <View style={styles.page}>
                {item.image && (
                    <View style={styles.imageContainer}>
                        <Image 
                            source={{ uri: item.image }} 
                            style={styles.onboardingImage} 
                            resizeMode="contain" 
                        />
                    </View>
                )}
                <View style={styles.textContainer}>
                    {item.type === 'branding' ? (
                        <Text style={[globalStyles.mainTitle, { marginBottom: 16, letterSpacing: -0.5 }]}>{item.title}</Text>
                    ) : (
                        <Text style={[globalStyles.mainTitle, { marginBottom: 16 }]}>{item.title}</Text>
                    )}
                    <Text style={styles.pageSubtext}>{item.subtext}</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            <FlatList
                ref={flatListRef}
                data={ONBOARDING_PAGES}
                keyExtractor={(item) => item.id}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onViewableItemsChanged={onViewableItemsChanged}
                viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
                renderItem={renderItem}
                keyboardShouldPersistTaps="handled"
            />

            <View style={styles.footer}>
                <View style={styles.indicatorContainer}>
                    {ONBOARDING_PAGES.map((_, index) => (
                        <View
                            key={index}
                            style={[
                                styles.indicator,
                                currentIndex === index ? styles.indicatorActive : null
                            ]}
                        />
                    ))}
                </View>

                <TouchableOpacity style={styles.nextBtnWrapper} onPress={handleNext} activeOpacity={0.8}>
                    <LinearGradient colors={['#1D2B8A', '#131C5E']} style={styles.nextBtn}>
                        <Text style={styles.nextBtnText}>
                            {currentIndex === ONBOARDING_PAGES.length - 1 ? "Get Started" : "Next"}
                        </Text>
                    </LinearGradient>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    page: { width, height: height - 150, paddingHorizontal: 24, justifyContent: 'center' },
    goalPageContent: { flex: 1, paddingTop: 20 },
    imageContainer: { width: '100%', alignItems: 'center', paddingVertical: 20 },
    onboardingImage: { width: '100%', height: 300 },
    textContainer: { alignItems: 'center' },
    pageSubtext: { fontSize: 16, color: C.textSec, textAlign: 'center', lineHeight: 24, paddingHorizontal: 20 },
    
    // Footer
    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, backgroundColor: C.bg },
    indicatorContainer: { flexDirection: 'row', justifyContent: 'center', marginBottom: 24, gap: 8 },
    indicator: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.border },
    indicatorActive: { width: 24, backgroundColor: C.deepBlue },
    nextBtnWrapper: { borderRadius: 30, overflow: 'hidden' },
    nextBtn: { paddingVertical: 18, alignItems: 'center' },
    nextBtnText: { color: C.white, fontSize: 18, fontWeight: '700' },

    // Goal Cards
    goalCard: { backgroundColor: C.white, borderRadius: 24, padding: 20, marginBottom: 15, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
    goalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    iconBox: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    goalTextWrap: { marginLeft: 12, flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: C.textMain },
    cardSub: { fontSize: 13, color: C.textSec },
    sliderRow: { flexDirection: 'row', alignItems: 'center' },
    slider: { flex: 1, height: 40 },
    valBadge: { width: 48, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
    valBadgeText: { fontSize: 13, fontWeight: '700', color: C.deepBlue },
    
    // Custom Goals
    sectionTitle: { fontSize: 18, fontWeight: '800', color: C.deepBlue, marginTop: 10, marginBottom: 10 },
    inputRow: { flexDirection: 'row', marginBottom: 15 },
    input: { flex: 1, backgroundColor: C.white, height: 50, borderRadius: 25, paddingHorizontal: 20, fontSize: 16, color: C.textMain, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
    addBtn: { width: 50, height: 50, marginLeft: 10 },
    addBtnGrad: { width: '100%', height: '100%', borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
    customGoalCard: { backgroundColor: C.white, borderRadius: 16, padding: 12, marginBottom: 10, elevation: 1, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5 },
    customGoalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    customGoalTitle: { flex: 1, fontSize: 15, fontWeight: '600', color: C.textMain },
    deleteBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.dangerBg, alignItems: 'center', justifyContent: 'center' },
    emptyText: { textAlign: 'center', color: C.textSec, fontSize: 14, marginTop: 20 },
});
