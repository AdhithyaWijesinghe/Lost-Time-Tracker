import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Platform,
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  Alert,
  FlatList
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  ArrowLeft, 
  Trash2, 
  BookOpen, 
  Plus, 
  History, 
  ChevronDown, 
  ChevronUp,
  Save,
  PenTool
} from 'lucide-react-native';
import { 
  collection, 
  addDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db, auth } from '../firebaseConfig';

const COLORS = {
  deepBlue: '#1A2151',
  tealGreen: '#008B8B',
  softTeal: '#B2DFDB',
  bg: '#F8FAFC',
  white: '#FFFFFF',
  textMain: '#0F172A',
  textSub: '#475569',
  accent: '#7B9AE8',
  danger: '#EF4444',
};

type JournalEntry = {
  id: string;
  content: string;
  createdAt: any;
};

const JournalScreen = () => {
  const router = useRouter();
  const [view, setView] = useState<'home' | 'entry' | 'history'>('home');
  const [content, setContent] = useState('');
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Helper to get start of current week
  const getStartOfWeek = () => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(now.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  useEffect(() => {
    // Robust Auth Guard: Listen for auth state before running queries
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (!user) {
        setLoading(false);
        return;
      }

      try {
        // Main query using the new index (userId filter is MANDATORY for rules)
        const q = query(
          collection(db, 'user_journals'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );

        const unsubscribeSnap = onSnapshot(q, (snapshot) => {
          const data = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })) as JournalEntry[];
          setJournals(data);
          setLoading(false);
        }, (error) => {
          console.error("JOURNAL PERMISSION ERROR:", error.message);
          // If error contains 'index', it might still be a permission block
          setLoading(false);
        });

        return () => unsubscribeSnap();
      } catch (err) {
        console.error("Journal query setup failed:", err);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Filter for the week count logic
  const weeklyCount = journals.filter(j => {
    const start = getStartOfWeek().getTime();
    const created = j.createdAt?.toDate ? j.createdAt.toDate().getTime() : 0;
    return created >= start;
  }).length;

  const handleSave = async () => {
    if (!content.trim()) {
      Alert.alert("Empty Entry", "Please write something before saving.");
      return;
    }

    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Auth Error", "You must be logged in to save a journal.");
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'user_journals'), {
        userId: user.uid,
        content: content.trim(),
        createdAt: serverTimestamp(),
      });
      setContent('');
      setView('home');
    } catch (error: any) {
      console.error("SAVE ERROR:", error.message);
      Alert.alert("Error", "Could not save your journal entry. Please check your connection.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      "Delete Entry",
      "Are you sure you want to delete this reflection?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'user_journals', id));
            } catch (error: any) {
              console.error("DELETE ERROR:", error.message);
            }
          }
        }
      ]
    );
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const renderJournalItem = ({ item }: { item: JournalEntry }) => (
    <View style={styles.entryCard}>
      <View style={styles.entryHeader}>
        <Text style={styles.entryDate}>{formatDate(item.createdAt)}</Text>
        <TouchableOpacity onPress={() => handleDelete(item.id)}>
          <Trash2 size={18} color={COLORS.danger} />
        </TouchableOpacity>
      </View>
      <Text style={styles.entrySnippet}>{item.content}</Text>
    </View>
  );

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
          <TouchableOpacity style={styles.backButton} onPress={() => view === 'home' ? router.push('/calm') : setView('home')}>
            <ArrowLeft size={24} color={COLORS.deepBlue} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {view === 'entry' ? 'New Journal' : view === 'history' ? 'All Entries' : 'Mindful Journal'}
          </Text>
          <View style={{ width: 40 }} />
        </View>
      </SafeAreaView>

      {view === 'home' && (
        <ScrollView contentContainerStyle={styles.homeContent} showsVerticalScrollIndicator={false}>
          <LinearGradient
            colors={[COLORS.tealGreen, COLORS.deepBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.statsCard}
          >
            <View style={styles.statsContent}>
              <View style={styles.iconBg}><BookOpen size={24} color="white" /></View>
              <View>
                <Text style={styles.statsTitle}>Journals this week</Text>
                <Text style={styles.statsCount}>{weeklyCount}</Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.actionGrid}>
            <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#EEF2FF' }]} onPress={() => setView('entry')}>
              <PenTool size={28} color={COLORS.tealGreen} />
              <Text style={styles.actionText}>Write Entry</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionCard, { backgroundColor: '#F0FDFA' }]} onPress={() => setView('history')}>
              <History size={28} color={COLORS.deepBlue} />
              <Text style={styles.actionText}>History</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {view === 'entry' && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.entryContent}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.textInput}
              placeholder="How are you feeling today?"
              placeholderTextColor={COLORS.textSub}
              multiline autoFocus
              value={content}
              onChangeText={setContent}
              textAlignVertical="top"
            />
          </View>
          <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
            {saving ? <ActivityIndicator color="white" /> : <Text style={styles.saveButtonText}>Save Reflection</Text>}
          </TouchableOpacity>
        </KeyboardAvoidingView>
      )}

      {view === 'history' && (
        <FlatList
          data={journals}
          renderItem={renderJournalItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={<Text style={styles.emptyText}>No entries found.</Text>}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  loaderContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F1F5F9', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: COLORS.deepBlue },
  homeContent: { padding: 20 },
  statsCard: { borderRadius: 28, padding: 24, marginBottom: 24 },
  statsContent: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  iconBg: { width: 56, height: 56, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  statsTitle: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  statsCount: { fontSize: 32, fontWeight: '800', color: COLORS.white },
  actionGrid: { flexDirection: 'row', gap: 16 },
  actionCard: { flex: 1, height: 140, borderRadius: 28, padding: 20, justifyContent: 'center', alignItems: 'center', gap: 12, backgroundColor: 'white', elevation: 2 },
  actionText: { fontSize: 15, fontWeight: '700', color: COLORS.deepBlue },
  entryContent: { flex: 1, padding: 20 },
  inputWrapper: { flex: 1, backgroundColor: COLORS.white, borderRadius: 28, padding: 20, marginBottom: 20 },
  textInput: { flex: 1, fontSize: 17, color: COLORS.textMain },
  saveButton: { backgroundColor: COLORS.tealGreen, height: 60, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  saveButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  listContainer: { padding: 20 },
  entryCard: { backgroundColor: COLORS.white, padding: 20, borderRadius: 24, marginBottom: 12, borderWidth: 1, borderColor: '#F1F5F9' },
  entryHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  entryDate: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  entrySnippet: { fontSize: 15, color: COLORS.textMain, lineHeight: 22 },
  emptyText: { textAlign: 'center', marginTop: 40, color: COLORS.textSub }
});

export default JournalScreen;
