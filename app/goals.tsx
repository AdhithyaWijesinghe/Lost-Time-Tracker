import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Platform,
    StatusBar,
    TextInput,
    KeyboardAvoidingView,
    ActivityIndicator,
    Alert,
    Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { globalStyles } from '../constants/globalStyles';
import Slider from '@react-native-community/slider';
import {
    Target,
    Clock,
    Plus,
    ArrowLeft,
    Trash2,
    CheckCircle2
} from 'lucide-react-native';
import { 
    collection, 
    query, 
    where, 
    onSnapshot,
    addDoc,
    doc,
    setDoc,
    deleteDoc,
    serverTimestamp,
    writeBatch
} from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';

const { width } = Dimensions.get('window');

// ─── Types ───
interface UserGoal {
    id?: string;
    userId: string;
    goalTitle: string;
    targetValue: number;
    category: 'productive' | 'screen' | 'custom';
    createdAt?: any;
    updatedAt?: any;
}

// ─── Colors ───
const C = {
    bg: '#F9FCFF',
    white: '#FFFFFF',
    deepBlue: '#1A237E',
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

const GoalsScreen = () => {
    const router = useRouter();

    // ─── State ───
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [debugMsg, setDebugMsg] = useState('');
    const [productiveTime, setProductiveTime] = useState(2);
    const [screenLimit, setScreenLimit] = useState(4);
    const [customGoals, setCustomGoals] = useState<UserGoal[]>([]);
    const [newGoalTitle, setNewGoalTitle] = useState('');

    // Track Firestore doc IDs for the fixed goals so we can update them
    const [productiveDocId, setProductiveDocId] = useState<string | null>(null);
    const [screenDocId, setScreenDocId] = useState<string | null>(null);

    // ─── Real-time Listener on user_goals ───
    useEffect(() => {
        const uid = auth.currentUser?.uid;
        if (!uid) {
            setDebugMsg('❌ No user signed in');
            setLoading(false);
            return;
        }
        setDebugMsg('🔄 Listening for goals... (uid: ' + uid.slice(0, 8) + '...)');

        const q = query(
            collection(db, 'user_goals'),
            where('userId', '==', uid)
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            if (snapshot.empty) {
                // New user — show defaults, no docs yet
                setProductiveTime(2);
                setScreenLimit(4);
                setCustomGoals([]);
                setProductiveDocId(null);
                setScreenDocId(null);
                setLoading(false);
                return;
            }

            const goals = snapshot.docs.map(d => ({
                id: d.id,
                ...d.data()
            })) as UserGoal[];

            const custom: UserGoal[] = [];

            goals.forEach(g => {
                if (g?.category === 'productive') {
                    setProductiveTime(g?.targetValue ?? 2);
                    setProductiveDocId(g?.id ?? null);
                } else if (g?.category === 'screen') {
                    setScreenLimit(g?.targetValue ?? 4);
                    setScreenDocId(g?.id ?? null);
                } else if (g?.category === 'custom') {
                    custom.push(g);
                }
            });

            // Sort custom goals newest first
            custom.sort((a: any, b: any) => {
                const tA = a?.createdAt?.toMillis?.() || 0;
                const tB = b?.createdAt?.toMillis?.() || 0;
                return tB - tA;
            });

            setCustomGoals(custom);
            setLoading(false);
        }, (error) => {
            console.error('[Goals] Snapshot error:', error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    // ─── Add Custom Goal ───
    const handleAddCustomGoal = async () => {
        const title = newGoalTitle.trim();
        if (!title) {
            Alert.alert('Empty Goal', 'Please type a goal title first.');
            return;
        }
        const uid = auth.currentUser?.uid;
        if (!uid) {
            Alert.alert('Not Signed In', 'Please sign in to save goals.');
            return;
        }

        setDebugMsg('🔄 Adding goal...');
        try {
            await addDoc(collection(db, 'user_goals'), {
                userId: uid,
                goalTitle: title,
                targetValue: 1,
                category: 'custom',
                createdAt: serverTimestamp(),
            });
            setNewGoalTitle('');
            setDebugMsg('✅ Goal added!');
            // onSnapshot will update the UI automatically
        } catch (error: any) {
            const msg = error?.message || 'Unknown error';
            setDebugMsg('❌ Add failed: ' + msg);
            console.error('[Goals] Add failed:', error?.code, msg);
            Alert.alert('Save Error', msg);
        }
    };

    // ─── Delete Custom Goal ───
    const handleDeleteGoal = async (goalId: string, goalTitle: string) => {
        Alert.alert(
            'Delete Goal',
            `Remove "${goalTitle}"?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        setDebugMsg('🔄 Deleting...');
                        try {
                            await deleteDoc(doc(db, 'user_goals', goalId));
                            setDebugMsg('✅ Deleted!');
                        } catch (error: any) {
                            const msg = error?.message || 'Unknown error';
                            setDebugMsg('❌ Delete failed: ' + msg);
                            console.error('[Goals] Delete failed:', error?.code, msg);
                            Alert.alert('Delete Error', msg);
                        }
                    }
                }
            ]
        );
    };

    // ─── Save and Continue (batch write) ───
    const handleSaveAndContinue = async () => {
        const uid = auth.currentUser?.uid;
        if (!uid) {
            Alert.alert('Not Signed In', 'Please sign in to save goals.');
            return;
        }

        setSaving(true);
        try {
            const batch = writeBatch(db);

            // 1. Productive Time goal
            if (productiveDocId) {
                const ref = doc(db, 'user_goals', productiveDocId);
                batch.set(ref, {
                    userId: uid,
                    goalTitle: 'Daily Productive Time',
                    targetValue: productiveTime,
                    category: 'productive',
                    updatedAt: serverTimestamp(),
                }, { merge: true });
            } else {
                const ref = doc(collection(db, 'user_goals'));
                batch.set(ref, {
                    userId: uid,
                    goalTitle: 'Daily Productive Time',
                    targetValue: productiveTime,
                    category: 'productive',
                    createdAt: serverTimestamp(),
                });
            }

            // 2. Screen Time Limit goal
            if (screenDocId) {
                const ref = doc(db, 'user_goals', screenDocId);
                batch.set(ref, {
                    userId: uid,
                    goalTitle: 'Daily Screen Time Limit',
                    targetValue: screenLimit,
                    category: 'screen',
                    updatedAt: serverTimestamp(),
                }, { merge: true });
            } else {
                const ref = doc(collection(db, 'user_goals'));
                batch.set(ref, {
                    userId: uid,
                    goalTitle: 'Daily Screen Time Limit',
                    targetValue: screenLimit,
                    category: 'screen',
                    createdAt: serverTimestamp(),
                });
            }

            await batch.commit();
            console.log('[Goals] ✅ All goals saved successfully.');
            router.push('/(tabs)/home');
        } catch (error: any) {
            console.error('[Goals] ❌ Save failed:', error?.code, error?.message);
            Alert.alert('Save Error', error?.message || 'Failed to save goals.');
        } finally {
            setSaving(false);
        }
    };

    // ─── Slider Component ───
    const GoalSlider = ({ value, onValueChange, max, label, color }: {
        value: number; onValueChange: (v: number) => void; max: number; label: string; color: string;
    }) => (
        <View style={styles.sliderRow}>
            <Slider
                style={styles.slider}
                minimumValue={0}
                maximumValue={max}
                step={1}
                value={value}
                onValueChange={onValueChange}
                minimumTrackTintColor={color}
                maximumTrackTintColor={C.lightGray}
                thumbTintColor={color}
            />
            <View style={[styles.valBadge, { backgroundColor: color + '33' }]}>
                <Text style={styles.valBadgeText}>{label}</Text>
            </View>
        </View>
    );

    // ─── Loading State ───
    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={C.purple} />
                <Text style={styles.loadingText}>Loading Goals...</Text>
            </View>
        );
    }

    // ─── Main UI ───
    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            <SafeAreaView edges={['top']} style={styles.safeHeader}>
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                        <ArrowLeft size={24} color={C.deepBlue} />
                    </TouchableOpacity>
                    <Text style={[globalStyles.mainTitle, { marginLeft: 15 }]}>Set Your Goals</Text>
                </View>
            </SafeAreaView>

            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                    
                    {/* Removed Debug Status as requested */}
                    
                    {/* ─── Fixed Goal: Productive Time ─── */}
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
                        <GoalSlider
                            value={productiveTime}
                            onValueChange={setProductiveTime}
                            max={12}
                            label={`${productiveTime}h`}
                            color={C.blue}
                        />
                    </View>

                    {/* ─── Fixed Goal: Screen Time Limit ─── */}
                    <View style={styles.goalCard}>
                        <View style={styles.goalHeader}>
                            <View style={[styles.iconBox, { backgroundColor: C.green }]}>
                                <Clock size={20} color={C.white} />
                            </View>
                            <View style={styles.goalTextWrap}>
                                <Text style={styles.cardTitle}>Screen Time Limit</Text>
                                <Text style={styles.cardSub}>Maximum hours per day</Text>
                            </View>
                        </View>
                        <GoalSlider
                            value={screenLimit}
                            onValueChange={setScreenLimit}
                            max={24}
                            label={`${screenLimit}h`}
                            color={C.green}
                        />
                    </View>

                    {/* ─── Custom Goals Section ─── */}
                    <Text style={styles.sectionTitle}>My Custom Goals</Text>

                    {/* Add New Goal Input */}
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

                    {/* Custom Goals List */}
                    {customGoals?.length === 0 && (
                        <View style={styles.emptyBox}>
                            <Text style={styles.emptyText}>No custom goals yet. Add one above!</Text>
                        </View>
                    )}

                    {customGoals?.map((goal) => (
                        <View key={goal?.id} style={styles.customGoalCard}>
                            <View style={styles.customGoalRow}>
                                <CheckCircle2 size={18} color={'#1D2B8A'} />
                                <Text style={styles.customGoalTitle}>{goal?.goalTitle ?? 'Untitled'}</Text>
                                <TouchableOpacity
                                    style={styles.deleteBtn}
                                    onPress={() => handleDeleteGoal(goal?.id!, goal?.goalTitle ?? 'this goal')}
                                >
                                    <Trash2 size={16} color={C.danger} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}

                    {/* Bottom spacer for sticky button */}
                    <View style={{ height: 100 }} />

                </ScrollView>
            </KeyboardAvoidingView>

            {/* ─── Sticky Save Button ─── */}
            <SafeAreaView edges={['bottom']} style={styles.footer}>
                <TouchableOpacity
                    style={styles.saveBtnWrapper}
                    onPress={handleSaveAndContinue}
                    disabled={saving}
                    activeOpacity={0.8}
                >
                    <LinearGradient colors={['#1D2B8A', '#131C5E']} style={styles.saveBtn}>
                        {saving ? (
                            <ActivityIndicator color="#FFF" />
                        ) : (
                            <Text style={styles.saveBtnText}>Save and Continue</Text>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </SafeAreaView>
        </View>
    );
};

// ─── Styles ───
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: C.bg },
    loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: C.bg },
    loadingText: { marginTop: 15, fontSize: 16, fontWeight: '600', color: C.deepBlue },
    safeHeader: { backgroundColor: C.bg, zIndex: 10 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', padding: 20 },
    backBtn: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: C.white,
        alignItems: 'center', justifyContent: 'center',
        elevation: 2, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 1 },
    },
    scrollContent: { padding: 20 },

    // Goal Cards
    goalCard: {
        backgroundColor: C.white, borderRadius: 24, padding: 20, marginBottom: 15,
        elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 2 },
    },
    goalHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 15 },
    iconBox: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
    goalTextWrap: { marginLeft: 12, flex: 1 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: C.textMain },
    cardSub: { fontSize: 13, color: C.textSec },

    // Slider
    sliderRow: { flexDirection: 'row', alignItems: 'center' },
    slider: { flex: 1, height: 40 },
    valBadge: { width: 48, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
    valBadgeText: { fontSize: 13, fontWeight: '700', color: C.deepBlue },

    // Section
    sectionTitle: { fontSize: 20, fontWeight: '800', color: C.deepBlue, marginTop: 25, marginBottom: 15 },

    // Input Row
    inputRow: { flexDirection: 'row', marginBottom: 20 },
    input: {
        flex: 1, backgroundColor: C.white, height: 56, borderRadius: 28,
        paddingHorizontal: 20, fontSize: 16, color: C.textMain,
        elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 1 },
    },
    addBtn: { width: 56, height: 56, marginLeft: 12 },
    addBtnGrad: { width: '100%', height: '100%', borderRadius: 28, alignItems: 'center', justifyContent: 'center' },

    // Empty State
    emptyBox: { alignItems: 'center', paddingVertical: 30 },
    emptyText: { color: C.textSec, fontSize: 14 },

    // Custom Goal Card
    customGoalCard: {
        backgroundColor: C.white, borderRadius: 16, padding: 16, marginBottom: 10,
        elevation: 1, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, shadowOffset: { width: 0, height: 1 },
    },
    customGoalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    customGoalTitle: { flex: 1, fontSize: 15, fontWeight: '600', color: C.textMain },
    deleteBtn: {
        width: 34, height: 34, borderRadius: 17, backgroundColor: C.dangerBg,
        alignItems: 'center', justifyContent: 'center',
    },

    // Footer
    footer: {
        backgroundColor: C.white, paddingHorizontal: 20,
        paddingBottom: Platform.OS === 'ios' ? 0 : 20,
        borderTopWidth: 1, borderTopColor: '#EEE',
    },
    saveBtnWrapper: { marginTop: 15, borderRadius: 28, overflow: 'hidden' },
    saveBtn: { paddingVertical: 18, alignItems: 'center' },
    saveBtnText: { color: '#FFF', fontSize: 18, fontWeight: '700' },
});

export default GoalsScreen;
