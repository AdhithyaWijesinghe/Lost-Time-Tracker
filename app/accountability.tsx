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
    Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
    ArrowLeft,
    User,
    CheckCircle,
    Send,
    Loader,
    XCircle,
    Mail
} from 'lucide-react-native';
import * as Linking from 'expo-linking';
import emailjs from '@emailjs/react-native';
import { auth, db } from '../firebaseConfig';
import { 
    createInvitation, 
    getActiveInvitation, 
    cancelInvitation,
    getUserProfile 
} from '../services/databaseService';
import { doc, onSnapshot, collection, query, where } from 'firebase/firestore';
import { Invitation, UserProfile } from '../types/database';

const COLORS = {
    deepBlue: '#1A237E',
    tealGreen: '#14B8A6',
    softPurple: '#B39DDB',
    darkPurple: '#9575CD',
    background: '#F9FAFB',
    textMain: '#1F2937',
    textSecondary: '#6B7280',
    white: '#FFFFFF',
    lightGray: '#F3F4F6',
    border: '#E5E7EB'
};

// EmailJS Configuration - MANUALLY UPDATE THESE VALUES
const EMAILJS_CONFIG = {
    SERVICE_ID: 'service_nukf1gp',
    TEMPLATE_ID: 'template_sq96m2v',
    PUBLIC_KEY: 'OMqoKY_gw-VFTf3zB'
};

// Initialize EmailJS
emailjs.init({ publicKey: EMAILJS_CONFIG.PUBLIC_KEY });

const AccountabilityScreen = () => {
    const router = useRouter();
    const [hasPartner, setHasPartner] = useState(false);
    const [partnerProfile, setPartnerProfile] = useState<UserProfile | null>(null);
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(true);
    const [invitation, setInvitation] = useState<Invitation | null>(null);
    const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);

    useEffect(() => {
        const user = auth.currentUser;
        if (!user) {
            router.replace('/login');
            return;
        }

        // 1. Listen to Current User Profile
        const unsubscribeUser = onSnapshot(doc(db, "users", user.uid), (doc) => {
            if (doc.exists()) {
                const profile = doc.data() as UserProfile;
                setCurrentUserProfile(profile);
                
                if (profile.partnerId) {
                    setHasPartner(true);
                    // Fetch partner profile
                    getUserProfile(profile.partnerId).then(setPartnerProfile);
                } else {
                    setHasPartner(false);
                }
            }
        });

        // 2. Listen to Invitations (Safe local filtering to avoid index issues)
        const invRef = collection(db, "invitations");
        const q = query(
            invRef, 
            where("status", "==", "pending")
        );

        const unsubscribeInv = onSnapshot(q, (snapshot) => {
            const userEmail = user.email?.toLowerCase();
            const uid = user.uid;
            
            const activeInv = snapshot.docs
                .map(d => ({ ...d.data(), id: d.id } as Invitation))
                .find(inv => inv.senderId === uid || inv.receiverEmail === userEmail);
            
            setInvitation(activeInv || null);
            setLoading(false);
        });

        return () => {
            unsubscribeUser();
            unsubscribeInv();
        };
    }, []);

    const handleInvite = async () => {
        const user = auth.currentUser;
        if (!user || !currentUserProfile) return;

        const emailTrimmed = email.toLowerCase().trim();
        
        // Email Validation Regex (prevents double dots and other common errors)
        const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

        if (!emailTrimmed) {
            Alert.alert("Error", "Please enter an email address.");
            return;
        }

        if (!emailRegex.test(emailTrimmed)) {
            Alert.alert("Invalid Email", "Please enter a valid email address (e.g., name@gmail.com).");
            return;
        }

        if (emailTrimmed === user.email?.toLowerCase()) {
            Alert.alert("Error", "You cannot invite yourself.");
            return;
        }

        setLoading(true);
        console.log("Attempting real-time invite send...");
        
        try {
            // 1. Explicit Initialization (Ensures key is fresh for this call)
            emailjs.init({ publicKey: EMAILJS_CONFIG.PUBLIC_KEY });

            // 2. Create Firestore Record
            await createInvitation({
                senderId: user.uid,
                senderName: currentUserProfile.name || "A friend",
                senderEmail: user.email || "",
                receiverEmail: emailTrimmed,
            });

            // 3. Prepare Template Variables
            const appLink = Linking.createURL('accountability');
            
            const templateParams = {
                partner_email: emailTrimmed,
                sender_name: currentUserProfile.name || "A friend",
                app_link: appLink,
            };

            // 4. Trigger EmailJS
            // Debug logs to verify Template and Recipient
            console.log("Template ID being used:", EMAILJS_CONFIG.TEMPLATE_ID);
            console.log("Recipient Email (partner_email):", templateParams.partner_email);
            console.log("Full Template Params:", templateParams);
            
            // We include the publicKey again in the send call for maximum compatibility
            await emailjs.send(
                EMAILJS_CONFIG.SERVICE_ID,
                EMAILJS_CONFIG.TEMPLATE_ID,
                templateParams,
                {
                    publicKey: EMAILJS_CONFIG.PUBLIC_KEY,
                }
            );

            setEmail('');
            Alert.alert("Success", "Invitation sent successfully! Your partner will receive an email shortly.");
        } catch (error: any) {
            console.error("EmailJS Full Error Log:", error);
            // Enhanced error message for better debugging
            const detail = error?.text || error?.message || "Possible network issue";
            Alert.alert(
                "Invitation Failed", 
                `Error: ${detail}. Please check your internet connection or EmailJS dashboard.`
            );
        } finally {
            setLoading(false);
        }
    };

    const handleCancelInvitation = async () => {
        if (!invitation?.id) return;
        
        Alert.alert(
            "Cancel Invitation",
            "Are you sure you want to cancel this invitation?",
            [
                { text: "No", style: "cancel" },
                { 
                    text: "Yes", 
                    onPress: async () => {
                        try {
                            await cancelInvitation(invitation.id!);
                        } catch (e) {
                            Alert.alert("Error", "Failed to cancel invitation.");
                        }
                    }
                }
            ]
        );
    };

    const handleSendUpdate = () => {
        Alert.alert("Update Sent", `Your progress has been shared with ${partnerProfile?.name || 'your partner'}.`);
    };

    const handleViewReports = () => {
        Alert.alert("Reports", "Opening detailed reports...");
    };

    const renderInviteState = () => {
        if (loading) {
            return (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
                    <Loader size={32} color={COLORS.deepBlue} />
                    <Text style={{ marginTop: 12, color: COLORS.textSecondary }}>Checking status...</Text>
                </View>
            );
        }

        if (invitation) {
            const isSender = invitation.senderId === auth.currentUser?.uid;
            return (
                <>
                    <LinearGradient
                        colors={['#FFF9C4', '#FFF59D']}
                        style={styles.cardInfo}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                    >
                        <View style={styles.iconCircle}>
                            <Mail size={28} color="#FBC02D" />
                        </View>
                        <Text style={[styles.sectionTitleCenter, { color: '#F57F17' }]}>Invitation Pending</Text>
                        <Text style={styles.descriptionCenter}>
                            {isSender 
                                ? `You've invited ${invitation.receiverEmail}. Waiting for them to accept!`
                                : `${invitation.senderName} (${invitation.senderEmail}) has invited you to be their partner!`}
                        </Text>
                    </LinearGradient>

                    <View style={styles.card}>
                        <Text style={[styles.cardHeader, { color: COLORS.deepBlue }]}>Actions</Text>
                        {isSender ? (
                            <TouchableOpacity onPress={handleCancelInvitation} activeOpacity={0.8}>
                                <View style={[styles.primaryButton, { backgroundColor: '#FFEBEE' }]}>
                                    <Text style={[styles.buttonText, { color: '#D32F2F' }]}>Cancel Invitation</Text>
                                    <XCircle size={18} color="#D32F2F" style={{ marginLeft: 8 }} />
                                </View>
                            </TouchableOpacity>
                        ) : (
                            <Text style={styles.descriptionCenter}>
                                Please check your email or wait for the partner to link your accounts.
                            </Text>
                        )}
                    </View>
                </>
            );
        }

        return (
            <>
                <LinearGradient
                    colors={['#F3E5F5', '#EDE7F6']}
                    style={styles.cardInfo}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                >
                    <View style={styles.iconCircle}>
                        <User size={28} color={COLORS.deepBlue} />
                    </View>
                    <Text style={[styles.sectionTitleCenter, { color: COLORS.deepBlue }]}>Find Your Partner</Text>
                    <Text style={styles.descriptionCenter}>
                        Invite a friend or family member to support your journey. You'll share progress and encourage each other!
                    </Text>
                </LinearGradient>

                <View style={styles.card}>
                    <Text style={[styles.cardHeader, { color: COLORS.deepBlue }]}>Benefits of Having a Partner</Text>
                    
                    <View style={styles.benefitRow}>
                        <CheckCircle size={20} color={COLORS.tealGreen} />
                        <View style={styles.benefitTextCont}>
                            <Text style={styles.benefitTitle}>Mutual Support</Text>
                            <Text style={styles.benefitSub}>Encourage each other to stay on track</Text>
                        </View>
                    </View>

                    <View style={styles.benefitRow}>
                        <CheckCircle size={20} color={COLORS.tealGreen} />
                        <View style={styles.benefitTextCont}>
                            <Text style={styles.benefitTitle}>Shared Progress</Text>
                            <Text style={styles.benefitSub}>Celebrate wins together</Text>
                        </View>
                    </View>

                    <View style={styles.benefitRow}>
                        <CheckCircle size={20} color={COLORS.tealGreen} />
                        <View style={styles.benefitTextCont}>
                            <Text style={styles.benefitTitle}>Gentle Accountability</Text>
                            <Text style={styles.benefitSub}>Non-judgmental check-ins</Text>
                        </View>
                    </View>
                </View>

                <View style={styles.card}>
                    <Text style={[styles.cardHeader, { color: COLORS.deepBlue }]}>Invite Your Partner</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="partner@email.com"
                        placeholderTextColor="#9CA3AF"
                        value={email}
                        onChangeText={setEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                    />
                    <TouchableOpacity onPress={handleInvite} activeOpacity={0.8} disabled={loading}>
                        <LinearGradient
                            colors={[COLORS.softPurple, COLORS.darkPurple]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.primaryButton}
                        >
                            <Text style={styles.buttonText}>{loading ? "Sending..." : "Send Invitation"}</Text>
                            {!loading && <Send size={18} color={COLORS.white} style={{ marginLeft: 8 }} />}
                        </LinearGradient>
                    </TouchableOpacity>
                </View>
            </>
        );
    };

    const renderDashboardState = () => (
        <>
            <View style={styles.card}>
                <View style={styles.profileRow}>
                    <View style={styles.avatarPurple}>
                        <Text style={styles.avatarText}>
                            {(partnerProfile?.name || "P").substring(0, 2).toUpperCase()}
                        </Text>
                    </View>
                    <View style={styles.profileInfo}>
                        <Text style={styles.profileName}>{partnerProfile?.name || 'Your Partner'}</Text>
                        <Text style={styles.profileRole}>Linked Account</Text>
                    </View>
                </View>
                <View style={styles.actionButtonsRow}>
                    <TouchableOpacity onPress={handleSendUpdate} activeOpacity={0.8} style={styles.flexBtn}>
                        <LinearGradient
                            colors={[COLORS.softPurple, COLORS.darkPurple]}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={styles.actionButtonGrad}
                        >
                            <Text style={styles.actionButtonText}>Send Update</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleViewReports} activeOpacity={0.8} style={[styles.flexBtn, styles.secondaryButton]}>
                        <Text style={styles.secondaryButtonText}>View Reports</Text>
                    </TouchableOpacity>
                </View>
            </View>

            <LinearGradient
                colors={['#F1F8E9', '#E8F5E9']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.cardGradient}
            >
                <Text style={[styles.cardHeader, { color: COLORS.deepBlue }]}>This Week's Report</Text>
                
                <View style={styles.reportRowOuter}>
                    <View style={styles.reportRow}>
                        <Text style={styles.reportLabel}>Daily Goal Met</Text>
                        <Text style={styles.reportValue}>5/7 days</Text>
                    </View>
                </View>

                <View style={styles.reportRowOuter}>
                    <View style={styles.reportRow}>
                        <Text style={styles.reportLabel}>Avg Productive Time</Text>
                        <Text style={styles.reportValue}>3.4 hours</Text>
                    </View>
                </View>

                <View style={styles.reportRowOuter}>
                    <View style={styles.reportRow}>
                        <Text style={styles.reportLabel}>Calm Sessions</Text>
                        <Text style={styles.reportValue}>8 times</Text>
                    </View>
                </View>
            </LinearGradient>

            <View style={styles.card}>
                <View style={styles.messageContainer}>
                    <View style={[styles.avatarPurple, { width: 44, height: 44, borderRadius: 22, marginTop: 4 }]}>
                        <Text style={[styles.avatarText, { fontSize: 16 }]}>JD</Text>
                    </View>
                    <View style={styles.messageBubble}>
                        <Text style={styles.messageText}>
                            Welcome to your shared space! You can now view each other's progress and stay motivated together.
                        </Text>
                    </View>
                </View>
                <Text style={styles.messageTime}>2 hours ago</Text>
            </View>
        </>
    );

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
                    <Text style={styles.headerTitle}>Accountability Partner</Text>
                </View>
            </SafeAreaView>

            <ScrollView
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {hasPartner ? renderDashboardState() : renderInviteState()}
                <View style={styles.bottomPadding} />
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'android' ? 40 : 20,
        paddingBottom: 20,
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
        color: COLORS.deepBlue,
        marginLeft: 18,
        letterSpacing: -0.5,
    },
    scrollContent: {
        paddingHorizontal: 24,
        paddingTop: 10,
    },
    card: {
        backgroundColor: COLORS.white,
        borderRadius: 28,
        padding: 24,
        marginBottom: 24,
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
    cardInfo: {
        borderRadius: 28,
        padding: 32,
        marginBottom: 24,
        alignItems: 'center',
    },
    cardGradient: {
        borderRadius: 28,
        padding: 24,
        marginBottom: 24,
    },
    iconCircle: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: COLORS.white,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 16,
    },
    sectionTitleCenter: {
        fontSize: 20,
        fontWeight: '800',
        color: COLORS.textMain,
        marginBottom: 12,
        textAlign: 'center',
    },
    descriptionCenter: {
        fontSize: 15,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    cardHeader: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textMain,
        marginBottom: 20,
    },
    benefitRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 16,
    },
    benefitTextCont: {
        marginLeft: 12,
        flex: 1,
    },
    benefitTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: COLORS.textMain,
    },
    benefitSub: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    input: {
        backgroundColor: COLORS.lightGray,
        borderRadius: 28,
        paddingHorizontal: 20,
        paddingVertical: 16,
        fontSize: 16,
        color: COLORS.textMain,
        marginBottom: 16,
    },
    primaryButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 28,
        paddingVertical: 18,
    },
    buttonText: {
        color: COLORS.white,
        fontSize: 16,
        fontWeight: '700',
    },
    profileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 24,
    },
    avatarPurple: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: COLORS.softPurple,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: {
        color: COLORS.white,
        fontSize: 20,
        fontWeight: '800',
    },
    profileInfo: {
        marginLeft: 16,
    },
    profileName: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textMain,
    },
    profileRole: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 4,
    },
    actionButtonsRow: {
        flexDirection: 'row',
        gap: 12,
    },
    flexBtn: {
        flex: 1,
    },
    actionButtonGrad: {
        borderRadius: 28,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButtonText: {
        color: COLORS.white,
        fontSize: 15,
        fontWeight: '700',
    },
    secondaryButton: {
        backgroundColor: COLORS.lightGray,
        borderRadius: 28,
        paddingVertical: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    secondaryButtonText: {
        color: COLORS.textMain,
        fontSize: 15,
        fontWeight: '600',
    },
    reportRowOuter: {
        backgroundColor: COLORS.white,
        borderRadius: 28,
        padding: 18,
        marginBottom: 12,
    },
    reportRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    reportLabel: {
        fontSize: 15,
        color: COLORS.textSecondary,
    },
    reportValue: {
        fontSize: 16,
        fontWeight: '700',
        color: COLORS.textMain,
    },
    messageContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
    },
    messageBubble: {
        flex: 1,
        backgroundColor: COLORS.lightGray,
        borderRadius: 28,
        padding: 18,
        marginLeft: 12,
        borderTopLeftRadius: 4, // Make it look like a chat bubble
    },
    messageText: {
        fontSize: 15,
        color: COLORS.textMain,
        lineHeight: 22,
    },
    messageTime: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginLeft: 56, // Account for avatar width + margin
        marginTop: 12,
    },
    bottomPadding: {
        height: 40,
    }
});

export default AccountabilityScreen;
