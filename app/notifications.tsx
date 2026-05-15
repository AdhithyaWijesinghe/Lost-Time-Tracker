import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    Platform,
    StatusBar,
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
    ArrowLeft,
    Bell
} from 'lucide-react-native';

// Professional Color Palette
const COLORS = {
    deepBlue: '#2563EB',
    tealGreen: '#14B8A6',
    softRed: '#EF4444',
    background: '#F9FAFB',
    textMain: '#1F2937',
    textSecondary: '#6B7280',
    white: '#FFFFFF'
};

const NOTIFICATION_PREFS_KEY = '@notification_preferences';

const initialPreferences = [
    { id: 'daily', label: 'Daily Reminders', sub: 'Gentle focus nudges', active: true },
    { id: 'break', label: 'Break Alerts', sub: 'Suggestions to rest', active: true },
    { id: 'partner', label: 'Partner Updates', sub: 'Accountability messages', active: false },
];

const NotificationsScreen = () => {
    const router = useRouter();
    const [preferences, setPreferences] = useState(initialPreferences);
    const [hasPermission, setHasPermission] = useState<boolean | null>(null);

    useEffect(() => {
        // Load saved preferences
        const loadPreferences = async () => {
            try {
                const saved = await AsyncStorage.getItem(NOTIFICATION_PREFS_KEY);
                if (saved) {
                    setPreferences(JSON.parse(saved));
                }
            } catch (error) {
                console.error("Failed to load preferences:", error);
            }
        };

        // Check and request permissions
        const checkPermissions = async () => {
            const { status: existingStatus } = await Notifications.getPermissionsAsync();
            let finalStatus = existingStatus;
            
            if (existingStatus !== 'granted') {
                const { status } = await Notifications.requestPermissionsAsync();
                finalStatus = status;
            }
            setHasPermission(finalStatus === 'granted');
        };

        loadPreferences();
        checkPermissions();
    }, []);

    const togglePreference = async (id: string) => {
        if (hasPermission === false) {
            Alert.alert(
                "Permissions Required",
                "Please enable notifications in your device settings to use this feature."
            );
        }

        const updatedPreferences = preferences.map(p => {
            if (p.id === id) {
                const newActive = !p.active;
                
                // If turning ON, schedule a test notification
                if (newActive && hasPermission) {
                    Notifications.scheduleNotificationAsync({
                        content: {
                            title: p.label + " Enabled",
                            body: "You'll now receive updates for " + p.label.toLowerCase() + ". This is a real-time test notification!",
                            sound: true,
                        },
                        trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
                    });
                }
                
                return { ...p, active: newActive };
            }
            return p;
        });

        setPreferences(updatedPreferences);
        
        try {
            await AsyncStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(updatedPreferences));
        } catch (error) {
            console.error("Failed to save preferences:", error);
        }
    };



    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.background, zIndex: 10 }}>
                <View style={styles.header}>
                    <TouchableOpacity
                        onPress={() => router.back()}
                        style={styles.backButton}
                        activeOpacity={0.7}
                    >
                        <ArrowLeft size={20} color={COLORS.textMain} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Notifications</Text>
                </View>
            </SafeAreaView>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >

                {/* Preferences Section */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Preferences</Text>

                    {preferences.map((item) => (
                        <View key={item.id} style={styles.settingRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={styles.settingLabel}>{item.label}</Text>
                                <Text style={styles.settingSub}>{item.sub}</Text>
                            </View>
                            <TouchableOpacity onPress={() => togglePreference(item.id)} activeOpacity={0.8}>
                                {item.active ? (
                                    <LinearGradient
                                        colors={[COLORS.tealGreen, '#4DB6AC']}
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.switchTrack}
                                    >
                                        <View style={[styles.switchThumb, { alignSelf: 'flex-end' }]} />
                                    </LinearGradient>
                                ) : (
                                    <View style={[styles.switchTrack, { backgroundColor: '#E5E7EB' }]}>
                                        <View style={[styles.switchThumb, { alignSelf: 'flex-start' }]} />
                                    </View>
                                )}
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>



                {/* Footer Gentle Info */}
                <LinearGradient
                    colors={['#E3F2FD', '#F3E5F5']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.footerInfo}
                >
                    <Bell size={18} color={COLORS.deepBlue} style={styles.footerIcon} />
                    <Text style={styles.footerText}>
                        All notifications are designed to be gentle and supportive. You're always in control of your focus time.
                    </Text>
                </LinearGradient>

            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    scrollContent: {
        padding: 24,
        paddingTop: Platform.OS === 'android' ? 40 : 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 32,
        paddingHorizontal: 24, // Move the button and title a little to the right
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.white,
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 8,
            },
            android: {
                elevation: 4,
            },
        }),
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: '#1A237E',
        marginLeft: 18,
        letterSpacing: -0.5,
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 28, // Rounded container radius 24-28
        padding: 24,
        marginBottom: 28,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.05,
                shadowRadius: 12,
            },
            android: {
                elevation: 3,
            },
        }),
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textMain,
        marginBottom: 20,
    },
    settingRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    settingLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textMain,
    },
    settingSub: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    switchTrack: {
        width: 52,
        height: 28,
        borderRadius: 14,
        padding: 3,
        justifyContent: 'center',
    },
    switchThumb: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: COLORS.white,
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 2,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textMain,
        marginBottom: 16,
        paddingLeft: 4,
    },
    listContainer: {
        gap: 14,
    },
    notificationItem: {
        backgroundColor: COLORS.white,
        borderRadius: 28, // Rounded container radius 28
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.03,
                shadowRadius: 6,
            },
            android: {
                elevation: 2,
            },
        }),
    },
    iconContainer: {
        width: 52,
        height: 52,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    notificationText: {
        flex: 1,
        marginLeft: 16,
    },
    notifTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: COLORS.textMain,
        marginBottom: 2,
    },
    notifMessage: {
        fontSize: 14,
        color: COLORS.textSecondary,
        lineHeight: 20,
    },
    notifTime: {
        fontSize: 12,
        color: '#9CA3AF',
        marginTop: 6,
        fontWeight: '500',
    },
    footerInfo: {
        marginTop: 32,
        marginBottom: 40,
        borderRadius: 28,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
    },
    footerIcon: {
        marginRight: 14,
    },
    footerText: {
        flex: 1,
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 20,
        fontStyle: 'italic',
    }
});

export default NotificationsScreen;