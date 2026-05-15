import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';

export interface UserStats {
  xp: number;
  level: number;
  badges: string[];
  streak: number;
  last_activity: any;
  total_glow_taps?: number;
}

export const useUserStats = () => {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) {
      setLoading(false);
      return;
    }

    const statsRef = doc(db, "user_stats", user.uid);
    
    // Set up real-time listener with error handling
    const unsubscribe = onSnapshot(statsRef, (docSnap) => {
      try {
        if (docSnap.exists()) {
          setStats(docSnap.data() as UserStats);
        } else {
          // If stats don't exist, initialize them (Empty State Handling)
          const initialStats: UserStats = {
            xp: 0,
            level: 1,
            badges: [],
            streak: 0,
            last_activity: serverTimestamp()
          };
          // We don't necessarily need to setDoc here immediately if we just want to show 0s
          // But it's good practice. We'll set it in the UI defaults anyway.
          setStats(initialStats);
        }
      } catch (err: any) {
        console.error("Error processing user stats:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, (err) => {
      console.error("Firestore onSnapshot error (user_stats):", err);
      setError(err.message);
      setLoading(false); // CRITICAL: prevent stuck loading
    });

    return unsubscribe;
  }, []);

  return { stats, loading, error };
};
