export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  xp: number;
  streak: number;
  level: number;
  badges: string[]; // List of badge IDs or names
  lastActiveDate: any; // Firestore Timestamp for streak tracking
  createdAt: any;   // Firestore Timestamp
  updatedAt: any;   // Firestore Timestamp
  partnerId?: string;
  partnerName?: string;
  partnerEmail?: string;
  photoURL?: string;
}

export interface Invitation {
  id?: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  receiverEmail: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: any;
}

export interface Activity {
  id?: string;      // Firestore document ID
  userId: string;
  date: any;        // Firestore Timestamp
  duration: number; // In seconds or minutes
  type: 'focus' | 'break' | 'distraction' | string;
  category: string; // e.g., "Work", "Gaming", "Social Media"
  note?: string;
}

export interface AppLog {
  id?: string;        // Firestore document ID
  userId: string;
  appName: string;    // e.g., "Instagram", "TikTok"
  timeSpent: number;  // Duration in minutes
  timestamp: any;     // Firestore Server Timestamp
}

export interface Goal {
  id?: string;
  userId: string;
  title: string;
  value: number;
  type: 'productive' | 'focus' | 'screen' | 'custom';
  createdAt: any;
}

export interface DailyLog {
  id?: string;
  userId: string;
  date: string; // ISO format YYYY-MM-DD
  productiveTime: number; // In hours
  screenTime: number; // In hours
  unproductiveTime: number; // In hours
  goalsMet: number;
  timestamp: any;
}

export interface Partnership {
  id?: string;
  userId: string;
  userName: string;
  partnerId: string;
  partnerName: string;
  status: 'active';
  createdAt: any;
}
