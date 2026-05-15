import React, { useState } from 'react';
import { View, TextInput, Button, Text, StyleSheet, Alert } from 'react-native';
import { signUp, logIn, logOut } from '../services/authService';

const AuthExample = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async () => {
    setLoading(true);
    const { user, error } = await signUp(email, password);
    setLoading(false);
    if (error) Alert.alert("Error Signing Up", error);
    else Alert.alert("Success", `User ${user?.email} created!`);
  };

  const handleLogIn = async () => {
    setLoading(true);
    const { user, error } = await logIn(email, password);
    setLoading(false);
    if (error) Alert.alert("Error Logging In", error);
    else Alert.alert("Success", `Welcome back, ${user?.email}!`);
  };

  const handleLogOut = async () => {
    const { error } = await logOut();
    if (error) Alert.alert("Error Logging Out", error);
    else Alert.alert("Success", "Logged out!");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase Auth Example</Text>
      
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />
      
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <View style={styles.buttonContainer}>
        <Button title={loading ? "Processing..." : "Sign Up"} onPress={handleSignUp} disabled={loading} />
        <Button title={loading ? "Processing..." : "Log In"} onPress={handleLogIn} disabled={loading} color="#4CAF50" />
      </View>

      <View style={styles.logoutSection}>
        <Button title="Log Out" onPress={handleLogOut} color="#f44336" />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 10,
    margin: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  logoutSection: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
  }
});

export default AuthExample;
