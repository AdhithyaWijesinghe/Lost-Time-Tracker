import React, { useState, useEffect } from 'react';
import {
    StyleSheet,
    View,
    Text,
    TouchableOpacity,
    Platform,
    StatusBar,
    FlatList,
    Alert,
    Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
    ArrowLeft,
    ChevronRight,
    Loader,
    UsersRound,
    Clock,
    TrendingDown,
    Mail,
    Check,
    X
} from 'lucide-react-native';
import { auth, db } from '../firebaseConfig';
import { getMyPartnerships, getLatestDailyLog, acceptInvitation, declineInvitation, getUserProfile } from '../services/databaseService';
import { Partnership, DailyLog, Invitation, UserProfile } from '../types/database';
import { onSnapshot, collection, query, where } from 'firebase/firestore';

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
    border: '#E5E7EB',
    softRed: '#EF5350'
};

const MyPartnersScreen = () => {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [partners, setPartners] = useState<(Partnership & { latestLog: DailyLog | null })[]>([]);
    const [pendingInvitations, setPendingInvitations] = useState<Invitation[]>([]);
    const [isInvModalVisible, setIsInvModalVisible] = useState(false);
    const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);

    useEffect(() => {
        fetchPartners();
        
        const user = auth.currentUser;
        if (!user) return;

        // Fetch current user profile for names in partnership
        getUserProfile(user.uid).then(setCurrentUserProfile);

        // Listen for pending invitations
        const userEmail = user.email?.toLowerCase();
        const invRef = collection(db, "invitations");
        const q = query(
            invRef,
            where("receiverEmail", "==", userEmail),
            where("status", "==", "pending")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const invs = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Invitation));
            setPendingInvitations(invs);
        });

        return () => unsubscribe();
    }, []);

    const fetchPartners = async () => {
        const user = auth.currentUser;
        if (!user) return;

        try {
            const partnershipList = await getMyPartnerships(user.uid);
            const enrichedPartners = await Promise.all(
                partnershipList.map(async (p) => {
                    const latestLog = await getLatestDailyLog(p.userId);
                    return { ...p, latestLog };
                })
            );
            setPartners(enrichedPartners);
        } catch (error) {
            console.error("Error fetching partners:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleAccept = async (invitation: Invitation) => {
        const user = auth.currentUser;
        if (!user || !currentUserProfile) return;

        try {
            setLoading(true);
            await acceptInvitation(invitation, user.uid, currentUserProfile.name);
            Alert.alert("Success", `You are now accountability partners with ${invitation.senderName}!`);
            setIsInvModalVisible(false);
            fetchPartners(); // Refresh list
        } catch (error) {
            console.error("Error accepting invitation:", error);
            Alert.alert("Error", "Failed to accept invitation. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleDecline = async (invitationId: string) => {
        try {
            await declineInvitation(invitationId);
            // The list will update automatically via onSnapshot
        } catch (error) {
            console.error("Error declining invitation:", error);
            Alert.alert("Error", "Failed to decline invitation.");
        }
    };

    const renderPartnerItem = ({ item }: { item: (Partnership & { latestLog: DailyLog | null }) }) => (
        <TouchableOpacity 
            style={styles.partnerCard}
            activeOpacity={0.7}
        >
            <View style={styles.cardContent}>
                <View style={styles.avatarContainer}>
                    <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                            {(item.userName || "U").substring(0, 2).toUpperCase()}
                        </Text>
                    </View>
                </View>
                
                <View style={styles.infoContainer}>
                    <Text style={styles.partnerName}>{item.userName || "User"}</Text>
                    <View style={styles.statsRow}>
                        <View style={styles.statMini}>
                            <Clock size={14} color={COLORS.tealGreen} />
                            <Text style={styles.statText}>
                                {item.latestLog ? `${item.latestLog.productiveTime}h Productive` : 'No logs yet'}
                            </Text>
                        </View>
                        <View style={[styles.statMini, { marginLeft: 12 }]}>
                            <TrendingDown size={14} color={COLORS.softRed} />
                            <Text style={styles.statText}>
                                {item.latestLog ? `${item.latestLog.unproductiveTime}h Wasted` : '-'}
                            </Text>
                        </View>
                    </View>
                </View>
                
                <ChevronRight size={20} color="#CBD5E1" />
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" />
            
            <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.background, zIndex: 10 }}>
                <View style={styles.header}>
                    <View style={styles.headerLeft}>
                        <TouchableOpacity
                            onPress={() => router.back()}
                            style={styles.backButton}
                            activeOpacity={0.7}
                        >
                            <ArrowLeft size={20} color={COLORS.textMain} />
                        </TouchableOpacity>
                        <Text style={styles.headerTitle}>My Partners</Text>
                    </View>
                    <TouchableOpacity
                        onPress={() => setIsInvModalVisible(true)}
                        style={styles.notificationButton}
                        activeOpacity={0.7}
                    >
                        <Mail size={22} color={COLORS.textMain} />
                        {pendingInvitations.length > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{pendingInvitations.length}</Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            </SafeAreaView>

            <Modal
                visible={isInvModalVisible}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setIsInvModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContainer}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Pending Invitations</Text>
                            <TouchableOpacity onPress={() => setIsInvModalVisible(false)}>
                                <X size={24} color={COLORS.textMain} />
                            </TouchableOpacity>
                        </View>

                        {pendingInvitations.length === 0 ? (
                            <View style={styles.emptyModalContent}>
                                <Mail size={48} color="#CBD5E1" />
                                <Text style={styles.emptyModalText}>No pending invitations</Text>
                            </View>
                        ) : (
                            <FlatList
                                data={pendingInvitations}
                                keyExtractor={(item) => item.id!}
                                renderItem={({ item }) => (
                                    <View style={styles.invitationCard}>
                                        <View style={styles.invitationInfo}>
                                            <Text style={styles.invSenderName}>{item.senderName}</Text>
                                            <Text style={styles.invSenderEmail}>{item.senderEmail}</Text>
                                        </View>
                                        <View style={styles.invActionRow}>
                                            <TouchableOpacity
                                                style={[styles.invBtn, { backgroundColor: COLORS.tealGreen }]}
                                                onPress={() => handleAccept(item)}
                                            >
                                                <Check size={18} color="white" />
                                                <Text style={styles.invBtnText}>Accept</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[styles.invBtn, { backgroundColor: COLORS.softRed }]}
                                                onPress={() => handleDecline(item.id!)}
                                            >
                                                <X size={18} color="white" />
                                                <Text style={styles.invBtnText}>Decline</Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                )}
                                contentContainerStyle={{ paddingBottom: 20 }}
                            />
                        )}
                    </View>
                </View>
            </Modal>

            {loading ? (
                <View style={styles.loadingContainer}>
                    <Loader size={32} color={COLORS.deepBlue} />
                    <Text style={styles.loadingText}>Fetching partners...</Text>
                </View>
            ) : (
                <FlatList
                    data={partners}
                    renderItem={renderPartnerItem}
                    keyExtractor={(item) => item.id || Math.random().toString()}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <UsersRound size={48} color="#CBD5E1" />
                            <Text style={styles.emptyTitle}>No Partners Yet</Text>
                            <Text style={styles.emptySub}>People who add you as an accountability partner will appear here.</Text>
                        </View>
                    }
                />
            )}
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
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingTop: Platform.OS === 'android' ? 40 : 20,
        paddingBottom: 20,
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    backButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.white,
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
            android: { elevation: 4 },
        }),
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: '800',
        color: COLORS.deepBlue,
        marginLeft: 18,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 12,
        color: COLORS.textSecondary,
        fontSize: 16,
    },
    listContent: {
        padding: 24,
    },
    partnerCard: {
        backgroundColor: COLORS.white,
        borderRadius: 24,
        padding: 16,
        marginBottom: 16,
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12 },
            android: { elevation: 3 },
        }),
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: COLORS.lightGray,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.softPurple,
        justifyContent: 'center',
        alignItems: 'center',
    },
    avatarText: {
        color: COLORS.white,
        fontWeight: 'bold',
        fontSize: 16,
    },
    infoContainer: {
        flex: 1,
        marginLeft: 16,
    },
    partnerName: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textMain,
        marginBottom: 4,
    },
    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statMini: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statText: {
        fontSize: 13,
        color: COLORS.textSecondary,
        marginLeft: 4,
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 100,
        paddingHorizontal: 40,
    },
    emptyTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: COLORS.textMain,
        marginTop: 20,
    },
    emptySub: {
        fontSize: 15,
        color: COLORS.textSecondary,
        textAlign: 'center',
        marginTop: 8,
        lineHeight: 22,
    },
    notificationButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: COLORS.white,
        alignItems: 'center',
        justifyContent: 'center',
        ...Platform.select({
            ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8 },
            android: { elevation: 4 },
        }),
    },
    badge: {
        position: 'absolute',
        top: 8,
        right: 8,
        backgroundColor: '#EF4444',
        minWidth: 18,
        height: 18,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 4,
        borderWidth: 2,
        borderColor: COLORS.white,
    },
    badgeText: {
        color: 'white',
        fontSize: 10,
        fontWeight: 'bold',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: COLORS.white,
        borderTopLeftRadius: 32,
        borderTopRightRadius: 32,
        maxHeight: '80%',
        padding: 24,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: '800',
        color: COLORS.deepBlue,
    },
    emptyModalContent: {
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyModalText: {
        marginTop: 16,
        color: COLORS.textSecondary,
        fontSize: 16,
    },
    invitationCard: {
        backgroundColor: COLORS.lightGray,
        borderRadius: 20,
        padding: 16,
        marginBottom: 16,
    },
    invitationInfo: {
        marginBottom: 16,
    },
    invSenderName: {
        fontSize: 18,
        fontWeight: '700',
        color: COLORS.textMain,
    },
    invSenderEmail: {
        fontSize: 14,
        color: COLORS.textSecondary,
        marginTop: 2,
    },
    invActionRow: {
        flexDirection: 'row',
        gap: 12,
    },
    invBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 14,
        gap: 6,
    },
    invBtnText: {
        color: 'white',
        fontWeight: '700',
        fontSize: 14,
    },
});

export default MyPartnersScreen;
