import { 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  serverTimestamp, 
  updateDoc,
  increment,
  Timestamp,
  arrayUnion,
  getCountFromServer,
  limit,
  deleteDoc
} from "firebase/firestore";

import { differenceInCalendarDays } from "date-fns";
import { db } from "../firebaseConfig";
import { UserProfile, Activity, AppLog, Goal, DailyLog, Invitation, Partnership } from "../types/database";

// Badge Requirements
const BADGE_REQUIREMENTS = [
  { id: 'focus_newbie', name: 'Focus Newbie', threshold: 1, type: 'sessions' },
  { id: 'focus_pro', name: 'Focus Pro', threshold: 50, type: 'sessions' },
  { id: 'week_warrior', name: '7-Day Strike', threshold: 7, type: 'streak' },
  { id: 'month_master', name: '30-Day Legend', threshold: 30, type: 'streak' },
];



/**
 * --- USER FUNCTIONS ---
 */

// Initialize or Update User Profile
export const saveUserProfile = async (profile: Partial<UserProfile>) => {
  if (!profile.uid) throw new Error("User UID is required");
  
  const userRef = doc(db, "users", profile.uid);
  await setDoc(userRef, {
    ...profile,
    updatedAt: serverTimestamp(),
  }, { merge: true });
};

// Fetch User Profile
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const userRef = doc(db, "users", uid);
  const userSnap = await getDoc(userRef);
  
  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  }
  return null;
};

// Award XP to a user
export const updateUserXP = async (uid: string, amount: number) => {
  const statsRef = doc(db, "user_stats", uid);
  await updateDoc(statsRef, {
    xp: increment(amount),
    updatedAt: serverTimestamp()
  });
};

// Update user streak based on activity date
export const updateUserStreak = async (uid: string) => {
  const statsRef = doc(db, "user_stats", uid);
  const statsSnap = await getDoc(statsRef);
  
  if (!statsSnap.exists()) return;
  
  const statsData = statsSnap.data() as any;
  const today = new Date();
  let newStreak = statsData.streak || 0;
  
  if (statsData.last_activity) {
    const lastActive = statsData.last_activity.toDate ? statsData.last_activity.toDate() : new Date(statsData.last_activity);
    const diff = differenceInCalendarDays(today, lastActive);
    
    if (diff === 1) {
      // Consecutive day!
      newStreak += 1;
    } else if (diff > 1) {
      // Missed a day, reset to 1
      newStreak = 1;
    }
    // If diff === 0, they already logged in today, keep streak the same
  } else {
    // First time logging in ever
    newStreak = 1;
  }
  
  await updateDoc(statsRef, {
    streak: newStreak,
    last_activity: serverTimestamp(), // Update today as last active
    updatedAt: serverTimestamp()
  });
  
  return newStreak;
};

// Check and unlock new badges for a user
export const checkForNewBadges = async (uid: string) => {
  const statsRef = doc(db, "user_stats", uid);
  const statsSnap = await getDoc(statsRef);
  
  if (!statsSnap.exists()) return [];
  
  const statsData = statsSnap.data() as any;
  const existingBadges = statsData.badges || [];
  
  // 1. Get Session Count from Firestore
  const activitiesRef = collection(db, "activities");
  const q = query(activitiesRef, where("userId", "==", uid));
  const snapshot = await getCountFromServer(q);
  const sessionCount = snapshot.data().count;
  
  const newBadges: string[] = [];
  
  // 2. Evaluate Requirements
  for (const badge of BADGE_REQUIREMENTS) {
    if (existingBadges.includes(badge.id)) continue;
    
    if (badge.type === 'sessions' && sessionCount >= badge.threshold) {
      newBadges.push(badge.id);
    } else if (badge.type === 'streak' && (statsData.streak || 0) >= badge.threshold) {
      newBadges.push(badge.id);
    }
  }
  
  // 3. Update User Doc if new badges earned
  if (newBadges.length > 0) {
    await updateDoc(statsRef, {
      badges: arrayUnion(...newBadges),
      updatedAt: serverTimestamp()
    });
  }
  
  return newBadges;
};



/**
 * --- ACTIVITY FUNCTIONS ---
 */

// Log a new activity
export const logActivity = async (activity: Omit<Activity, 'id'>) => {
  const activitiesRef = collection(db, "activities");
  const docRef = await addDoc(activitiesRef, {
    ...activity,
    date: activity.date || serverTimestamp(), // Keep legacy date field
    timestamp: serverTimestamp(), // Add timestamp field for new indexes
  });
  return docRef.id;
};

// Get activities for a specific user
export const getUserActivities = async (userId: string, limitCount: number = 20): Promise<Activity[]> => {
  const activitiesRef = collection(db, "activities");
  const q = query(
    activitiesRef, 
    where("userId", "==", userId), 
    orderBy("date", "desc"),
    limit(limitCount)
  );

  
  // Note: orderBy requires a Firestore index. 
  // If you get an error in logs, click the link Firebase provides to create the index.
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Activity));
};

// Calculate total time spent for a specific user
export const calculateTotalTime = (activities: Activity[]): number => {
  return activities.reduce((total, activity) => total + (activity.duration || 0), 0);
};


/**
 * --- APP LOG FUNCTIONS (Manual Time Tracking) ---
 */

// Save a manual app usage log
export const saveAppUsage = async (log: Omit<AppLog, 'id' | 'timestamp'>) => {
  const logsRef = collection(db, "app_usage");
  const docRef = await addDoc(logsRef, {
    ...log,
    timestamp: serverTimestamp(),
  });
  return docRef.id;
};

// Get today's app logs for a user
export const getTodayAppLogs = async (userId: string): Promise<AppLog[]> => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();

  const logsRef = collection(db, "app_usage");
  // Simplified query to avoid index errors
  const q = query(logsRef, where("userId", "==", userId));

  const snapshot = await getDocs(q);
  const allLogs = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as AppLog));

  // Filter for today in memory and sort by timestamp desc
  return allLogs
    .filter(log => {
      const logTime = log.timestamp?.toDate ? log.timestamp.toDate().getTime() : new Date(log.timestamp).getTime();
      return logTime >= startOfDay && logTime < endOfDay;
    })
    .sort((a, b) => {
      const tA = a.timestamp?.toDate ? a.timestamp.toDate().getTime() : new Date(a.timestamp).getTime();
      const tB = b.timestamp?.toDate ? b.timestamp.toDate().getTime() : new Date(b.timestamp).getTime();
      return tB - tA;
    });
};

// Get daily average (last 7 days)
export const getDailyAverage = async (userId: string): Promise<number> => {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).getTime();

  const logsRef = collection(db, "app_usage");
  // Simplified query to avoid index errors
  const q = query(logsRef, where("userId", "==", userId));

  const snapshot = await getDocs(q);
  if (snapshot.empty) return 0;

  const allLogs = snapshot.docs.map(doc => doc.data() as AppLog);
  
  // Filter for last 7 days in memory
  const recentLogs = allLogs.filter(log => {
    const logTime = log.timestamp?.toDate ? log.timestamp.toDate().getTime() : new Date(log.timestamp).getTime();
    return logTime >= sevenDaysAgo;
  });

  if (recentLogs.length === 0) return 0;

  const totalMinutes = recentLogs.reduce((sum, log) => sum + (log.timeSpent || 0), 0);

  // Count unique days that have logs
  const uniqueDays = new Set(
    recentLogs.map(log => {
      const d = log.timestamp?.toDate ? log.timestamp.toDate() : new Date(log.timestamp);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  );

  return Math.round(totalMinutes / Math.max(uniqueDays.size, 1));
};


/**
 * --- GOAL FUNCTIONS ---
 */

// Save or update a goal
export const saveGoal = async (goal: Omit<Goal, 'id' | 'createdAt'> & { id?: string }) => {
  const goalsRef = collection(db, "goals");
  
  if (goal.id) {
    const docRef = doc(db, "goals", goal.id);
    await setDoc(docRef, { ...goal, createdAt: serverTimestamp() }, { merge: true });
    return goal.id;
  } else {
    const docRef = await addDoc(goalsRef, {
      ...goal,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  }
};

// Get all goals for a user
export const getUserGoals = async (userId: string): Promise<Goal[]> => {
  const goalsRef = collection(db, "goals");
  const q = query(
    goalsRef,
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as Goal));
};

// Delete a goal
export const deleteGoal = async (goalId: string) => {
  const docRef = doc(db, "goals", goalId);
  await deleteDoc(docRef);
};



/**
 * --- DAILY LOG FUNCTIONS ---
 */

// Fetch daily logs for a date range
export const getUserDailyLogs = async (userId: string, startDate: Date, endDate: Date): Promise<DailyLog[]> => {
  const logsRef = collection(db, "daily_logs");
  const q = query(
    logsRef,
    where("userId", "==", userId),
    where("timestamp", ">=", Timestamp.fromDate(startDate)),
    where("timestamp", "<=", Timestamp.fromDate(endDate)),
    orderBy("timestamp", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as DailyLog));
};

// Fetch app usage logs for a date range
export const getUserAppUsage = async (userId: string, startDate: Date, endDate: Date): Promise<AppLog[]> => {
  const logsRef = collection(db, "app_usage");
  const q = query(
    logsRef,
    where("userId", "==", userId),
    where("timestamp", ">=", Timestamp.fromDate(startDate)),
    where("timestamp", "<=", Timestamp.fromDate(endDate)),
    orderBy("timestamp", "asc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  } as AppLog));
};


/**
 * --- ACCOUNTABILITY PARTNER FUNCTIONS ---
 */

// Create a new invitation
export const createInvitation = async (invitation: Omit<Invitation, 'id' | 'createdAt' | 'status'>) => {
  const invRef = collection(db, "invitations");
  const docRef = await addDoc(invRef, {
    ...invitation,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

// Check for active invitation (sent or received)
export const getActiveInvitation = async (email: string, userId: string) => {
  const invRef = collection(db, "invitations");
  
  // Sent invitations
  const qSent = query(
    invRef, 
    where("senderId", "==", userId), 
    where("status", "==", "pending")
  );
  
  // Received invitations
  const qReceived = query(
    invRef, 
    where("receiverEmail", "==", email), 
    where("status", "==", "pending")
  );
  
  const [sentSnap, receivedSnap] = await Promise.all([
    getDocs(qSent),
    getDocs(qReceived)
  ]);
  
  if (!sentSnap.empty) return { ...sentSnap.docs[0].data(), id: sentSnap.docs[0].id } as Invitation;
  if (!receivedSnap.empty) return { ...receivedSnap.docs[0].data(), id: receivedSnap.docs[0].id } as Invitation;
  
  return null;
};

// Cancel invitation
export const cancelInvitation = async (invitationId: string) => {
  const docRef = doc(db, "invitations", invitationId);
  await deleteDoc(docRef);
};

/**
 * --- PARTNERSHIP FUNCTIONS ---
 */

// Get users who have added this user as a partner
export const getMyPartnerships = async (uid: string): Promise<Partnership[]> => {
  const partnershipsRef = collection(db, "partnerships");
  const q = query(
    partnershipsRef, 
    where("partnerId", "==", uid), 
    where("status", "==", "active")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Partnership));
};

// Get the latest log for a partner
export const getLatestDailyLog = async (userId: string): Promise<DailyLog | null> => {
  const logsRef = collection(db, "daily_logs");
  const q = query(
    logsRef, 
    where("userId", "==", userId), 
    orderBy("timestamp", "desc"), 
    limit(1)
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as DailyLog;
};

// Accept invitation
export const acceptInvitation = async (invitation: Invitation, currentUserId: string, currentUserName: string) => {
  const invRef = doc(db, "invitations", invitation.id!);
  
  // 1. Update invitation status
  await updateDoc(invRef, {
    status: 'accepted'
  });

  // 2. Create partnership document (for bidirectional tracking)
  const partnershipsRef = collection(db, "partnerships");
  
  // Doc 1: User A is a partner to User B
  await addDoc(partnershipsRef, {
    userId: invitation.senderId,
    userName: invitation.senderName,
    partnerId: currentUserId,
    partnerName: currentUserName,
    status: 'active',
    createdAt: serverTimestamp()
  });

  // Doc 2: User B is a partner to User A
  await addDoc(partnershipsRef, {
    userId: currentUserId,
    userName: currentUserName,
    partnerId: invitation.senderId,
    partnerName: invitation.senderName,
    status: 'active',
    createdAt: serverTimestamp()
  });

  // 3. Update both users' documents to link them directly
  const currentUserRef = doc(db, "users", currentUserId);
  const senderUserRef = doc(db, "users", invitation.senderId);

  await updateDoc(currentUserRef, {
    partnerId: invitation.senderId,
    partnerName: invitation.senderName,
    partnerEmail: invitation.senderEmail
  });

  await updateDoc(senderUserRef, {
    partnerId: currentUserId,
    partnerName: currentUserName,
    partnerEmail: invitation.receiverEmail
  });
};

// Decline/Delete invitation
export const declineInvitation = async (invitationId: string) => {
  const docRef = doc(db, "invitations", invitationId);
  await deleteDoc(docRef);
};

