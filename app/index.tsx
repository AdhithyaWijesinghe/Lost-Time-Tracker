import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { View, ActivityIndicator } from 'react-native';
import { auth } from '../firebaseConfig';

export default function Index() {
    const [isReady, setIsReady] = useState(false);
    const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const checkStatus = async () => {
            try {
                const value = await AsyncStorage.getItem('has_seen_onboarding');
                setHasSeenOnboarding(value === 'true');
            } catch (e) {
                console.error("Error reading onboarding status", e);
            }
            
            // Note: auth.onAuthStateChanged is better, but since auth is initialized synchronously 
            // we can do a quick check, though it might be null initially.
            const unsubscribe = auth.onAuthStateChanged((user) => {
                setIsAuthenticated(!!user);
                setIsReady(true);
            });
            
            return unsubscribe;
        };
        
        checkStatus();
    }, []);

    if (!isReady) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F9FCFF' }}>
                <ActivityIndicator size="large" color="#1A237E" />
            </View>
        );
    }

    if (true || !hasSeenOnboarding) { // Temporarily forced to true for testing
        return <Redirect href="/onboarding" />;
    }

    if (!isAuthenticated) {
        return <Redirect href="/login" />;
    }

    return <Redirect href="/(tabs)/home" />;
}