import { 
  collection, 
  doc, 
  serverTimestamp, 
  writeBatch, 
  getDocs, 
  deleteDoc 
} from 'firebase/firestore';
import { db } from '../firebaseConfig';

const AUDIO_BASE_URL = 'https://github.com/AdhithyaWijesinghe/lost-time-audio/raw/81d2bcdf55ec44db4bccf5252fcdd8b979538a28/';

// Exactly 16 unique tracks from the provided GitHub links
export const meditationContent = [
  { id: 'music_001', title: 'Rain on Window', moodTag: 'sad', audioUrl: `${AUDIO_BASE_URL}music1.mp3`, duration: 300, themeColor: '#E2E8F0', category: 'Soundscape' },
  { id: 'music_002', title: 'Soft Piano', moodTag: 'sad', audioUrl: `${AUDIO_BASE_URL}music2.mp3`, duration: 480, themeColor: '#CBD5E1', category: 'Music' },
  { id: 'music_003', title: 'Ocean Waves', moodTag: 'sad', audioUrl: `${AUDIO_BASE_URL}music3.mp3`, duration: 420, themeColor: '#F1F5F9', category: 'Nature' },
  { id: 'music_004', title: 'Lo-fi Sad Chill', moodTag: 'sad', audioUrl: `${AUDIO_BASE_URL}music4.mp3`, duration: 600, themeColor: '#E2E8F0', category: 'Music' },
  { id: 'music_005', title: 'Self-Compassion', moodTag: 'sad', audioUrl: `${AUDIO_BASE_URL}music5.mp3`, duration: 360, themeColor: '#F8FAFC', category: 'Guided' },
  { id: 'music_006', title: 'Upbeat Lo-fi', moodTag: 'happy', audioUrl: `${AUDIO_BASE_URL}music6.mp3`, duration: 300, themeColor: '#FEF3C7', category: 'Music' },
  { id: 'music_007', title: 'Acoustic Sunshine', moodTag: 'happy', audioUrl: `${AUDIO_BASE_URL}music7.mp3`, duration: 480, themeColor: '#FDE68A', category: 'Music' },
  { id: 'music_008', title: 'Instrumental Pop', moodTag: 'happy', audioUrl: `${AUDIO_BASE_URL}music8.mp3`, duration: 420, themeColor: '#FFFBEB', category: 'Music' },
  { id: 'music_009', title: 'Morning Motivation', moodTag: 'happy', audioUrl: `${AUDIO_BASE_URL}music9.mp3`, duration: 600, themeColor: '#FEF3C7', category: 'Guided' },
  { id: 'music_010', title: 'Nature Birds', moodTag: 'happy', audioUrl: `${AUDIO_BASE_URL}music10.mp3`, duration: 360, themeColor: '#FDE68A', category: 'Nature' },
  { id: 'music_011', title: 'Deep Sleep Rain', moodTag: 'tired', audioUrl: `${AUDIO_BASE_URL}music11.mp3`, duration: 900, themeColor: '#EDE9FE', category: 'Soundscape' },
  { id: 'music_012', title: 'Ambient Space', moodTag: 'tired', audioUrl: `${AUDIO_BASE_URL}music12.mp3`, duration: 1200, themeColor: '#DDD6FE', category: 'Music' },
  { id: 'music_013', title: 'Calm Piano Sleep', moodTag: 'tired', audioUrl: `${AUDIO_BASE_URL}music13.mp3`, duration: 720, themeColor: '#F5F3FF', category: 'Music' },
  { id: 'music_014', title: 'Night Crickets', moodTag: 'tired', audioUrl: `${AUDIO_BASE_URL}music14.mp3`, duration: 600, themeColor: '#EDE9FE', category: 'Nature' },
  { id: 'music_015', title: 'Guided Sleep', moodTag: 'tired', audioUrl: `${AUDIO_BASE_URL}music15.mp3`, duration: 480, themeColor: '#DDD6FE', category: 'Guided' },
  { id: 'music_016', title: '4-7-8 Breathing', moodTag: 'anxiety', audioUrl: `${AUDIO_BASE_URL}music16.mp3`, duration: 300, themeColor: '#D1FAE5', category: 'Guided' },
];

export async function cleanAndSeedLibrary() {
  try {
    const meditationCollection = collection(db, 'meditation_content');
    
    // 1. Fetch and Delete all existing records
    const snapshot = await getDocs(meditationCollection);
    const deleteBatch = writeBatch(db);
    snapshot.docs.forEach((doc) => {
      deleteBatch.delete(doc.ref);
    });
    await deleteBatch.commit();
    console.log(`🗑️ Deleted ${snapshot.docs.length} old tracks.`);

    // 2. Seed the 16 new tracks
    const seedBatch = writeBatch(db);
    meditationContent.forEach((item) => {
      const docRef = doc(meditationCollection, item.id);
      seedBatch.set(docRef, {
        ...item,
        createdAt: serverTimestamp(),
      });
    });

    await seedBatch.commit();
    console.log('✅ Successfully seeded 16 GitHub tracks.');
    return true;
  } catch (error) {
    console.error('❌ Sync error:', error);
    return false;
  }
}
