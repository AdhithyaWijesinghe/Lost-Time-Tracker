import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { globalStyles } from '../constants/globalStyles';
import {
  User,
  Mail,
  Phone,
  Camera,
  ArrowLeft,
  Save,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { auth, db } from '../firebaseConfig';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { updateProfile, updateEmail } from 'firebase/auth';

const COLORS = {
  white: "#FFFFFF",
  bgLight: "#F8F9FE",
  textDark: "#1A237E",
  textGray: "#94A3B8",
  primary: "#7B9AE8",
  teal: "#148ee0ff",
  border: "#F1F5F9",
};

export default function EditProfileScreen() {
  const router = useRouter();
  const user = auth.currentUser;

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form State
  const [name, setName] = useState(user?.displayName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [profileImage, setProfileImage] = useState(user?.photoURL || null);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const docRef = doc(db, "users", user.uid);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        setName(data.name || user.displayName || "");
        setEmail(user.email || "");
        setPhone(data.phone || "");
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    Alert.alert(
      "Update Profile Photo",
      "Choose an option",
      [
        {
          text: "Take Photo",
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Camera access is required to take a new photo.');
              return;
            }
            let result = await ImagePicker.launchCameraAsync({
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.5,
            });
            if (!result.canceled) setProfileImage(result.assets[0].uri);
          }
        },
        {
          text: "Choose from Gallery",
          onPress: async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') {
              Alert.alert('Permission Denied', 'Gallery access is required to pick a photo.');
              return;
            }
            let result = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              allowsEditing: true,
              aspect: [1, 1],
              quality: 0.5,
            });
            if (!result.canceled) setProfileImage(result.assets[0].uri);
          }
        },
        { text: "Cancel", style: "cancel" }
      ]
    );
  };

  const handleSave = async () => {
    if (!user) {
      Alert.alert("Error", "You must be logged in to update your profile.");
      return;
    }

    setSaving(true);
    try {
      // 1. Update Firebase Auth Profile (Photo and Name)
      await updateProfile(user, {
        displayName: name,
        photoURL: profileImage
      });

      // 2. Update Firebase Auth Email
      if (email !== user.email) {
        try {
          await updateEmail(user, email);
        } catch (e: any) {
          if (e.code === 'auth/requires-recent-login') {
            Alert.alert("Re-authentication Required", "Changing your email requires a recent login. Please log out and log back in.");
          } else {
            throw e;
          }
        }
      }

      // 3. Update Firestore
      const userRef = doc(db, "users", user.uid);
      await setDoc(userRef, {
        name,
        phone,
        photoURL: profileImage,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      Alert.alert("Success", "Profile updated successfully!");
      router.back();
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header with Back Button */}
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.bgLight, zIndex: 10 }}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color={COLORS.textDark} />
          </TouchableOpacity>
          <Text style={globalStyles.mainTitle}>Edit Profile</Text>
          <View style={{ width: 44 }} />
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollPadding}>

        {/* Consolidated Picture Part */}
        <View style={styles.imageContainer}>
          <View style={styles.avatarWrapper}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.avatarImg} />
            ) : (
              <View style={styles.placeholderAvatar}>
                <User size={60} color={COLORS.primary} />
              </View>
            )}
            <TouchableOpacity
              style={styles.cameraIconBtn}
              onPress={pickImage}
              activeOpacity={0.8}
            >
              <Camera size={20} color="white" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={pickImage} style={styles.editPhotoTextBtn}>
            <Text style={styles.editPhotoText}>Edit Photo</Text>
          </TouchableOpacity>
        </View>

        {/* Edit Form */}
        <View style={styles.formSection}>
          <Text style={styles.sectionLabel}>Personal Info</Text>

          {/* Name Input */}
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}>
              <User size={20} color={COLORS.primary} />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
            />
          </View>

          {/* Email Input */}
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}>
              <Mail size={20} color={COLORS.primary} />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          {/* Phone Input */}
          <View style={styles.inputGroup}>
            <View style={styles.inputIcon}>
              <Phone size={20} color={COLORS.primary} />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Save size={20} color="white" />
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </>
          )}
        </TouchableOpacity>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bgLight,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bgLight,
  },
  scrollPadding: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 15,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 4 },
      android: { elevation: 3 },
    }),
  },
  imageContainer: {
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 40,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 12,
  },
  placeholderAvatar: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarImg: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    borderColor: COLORS.white,
  },
  cameraIconBtn: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: COLORS.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  editPhotoTextBtn: {
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  editPhotoText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 16,
  },
  formSection: {
    marginBottom: 32,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textGray,
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginLeft: 4,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 28, // Per user request: radius 28
    marginBottom: 16,
    paddingHorizontal: 20,
    height: 64,
    ...Platform.select({
      ios: { shadowColor: "#000", shadowOpacity: 0.03, shadowRadius: 10 },
      android: { elevation: 2 }
    })
  },
  inputIcon: {
    width: 32,
    alignItems: 'center',
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textDark,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: "#1D2B8A",
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 30,
    gap: 12,
    ...Platform.select({
      ios: { shadowColor: "#1D2B8A", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 12 },
      android: { elevation: 6 }
    })
  },
  saveBtnText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
  }
});
