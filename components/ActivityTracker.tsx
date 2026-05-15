import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { logActivity, getUserActivities, calculateTotalTime } from '../services/databaseService';
import { auth } from '../firebaseConfig';
import { Activity } from '../types/database';

const ActivityTracker = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(auth.currentUser?.uid || null);

  useEffect(() => {
    // Listen for auth changes to update UID
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUserId(user ? user.uid : null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (userId) fetchActivities();
  }, [userId]);

  const fetchActivities = async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const data = await getUserActivities(userId);
      setActivities(data);
    } catch (error) {
      console.error("Error fetching activities:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackSession = async (type: string, durationInMinutes: number) => {
    if (!userId) return;
    
    const newActivity = {
      userId,
      type,
      duration: durationInMinutes,
      category: "Mental Health",
      date: new Date(),
    };

    try {
      await logActivity(newActivity);
      await fetchActivities(); // Refresh list
    } catch (error) {
      console.error("Error logging activity:", error);
    }
  };

  const totalTime = calculateTotalTime(activities);

  return (
    <View style={styles.outerContainer}>
      <Text style={styles.header}>Activity Dashboard</Text>
      
      {/* Stats Card */}
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>Total Time Spent</Text>
        <Text style={styles.statsValue}>{totalTime} mins</Text>
        <Text style={styles.statsSubtitle}>{activities.length} sessions logged</Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.buttonRow}>
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: '#4CAF50' }]} 
          onPress={() => handleTrackSession('Focus', 25)}
        >
          <Text style={styles.buttonText}>+25m Focus</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: '#2196F3' }]} 
          onPress={() => handleTrackSession('Break', 5)}
        >
          <Text style={styles.buttonText}>+5m Break</Text>
        </TouchableOpacity>
      </View>

      {/* History List */}
      <Text style={styles.historyTitle}>Recent History</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#6200ee" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => item.id || Math.random().toString()}
          renderItem={({ item }) => (
            <View style={styles.historyItem}>
              <View>
                <Text style={styles.activityType}>{item.type}</Text>
                <Text style={styles.activityDate}>
                  {item.date?.toDate ? item.date.toDate().toLocaleDateString() : 'Just now'}
                </Text>
              </View>
              <Text style={styles.activityDuration}>{item.duration}m</Text>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>No sessions tracked yet.</Text>}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F5f7fa',
  },
  header: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 20,
  },
  statsCard: {
    backgroundColor: '#ffffff',
    padding: 25,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  statsTitle: {
    fontSize: 14,
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statsValue: {
    fontSize: 48,
    fontWeight: '800',
    color: '#6200ee',
    marginVertical: 8,
  },
  statsSubtitle: {
    fontSize: 14,
    color: '#888',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  actionButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 12,
    width: '48%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
  },
  historyItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  activityType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  activityDate: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  activityDuration: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 20,
  }
});

export default ActivityTracker;
