import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ImageBackground,
  Modal,
  Alert,
  Animated,
  Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

const API_KEY = "AIzaSyDokmXOGbwfgYKHpWVUfr8PyCRSmAKkyMM";
const SIGN_IN_URL = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`;
const PASSWORD_RESET_URL = `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${API_KEY}`;
const CONFIRM_RESET_URL = `https://identitytoolkit.googleapis.com/v1/accounts:resetPassword?key=${API_KEY}`;

const SignInScreen = ({ onLogin }) => {
  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shakeAnimation] = useState(new Animated.Value(0));
  
  // Forgot password states
  const [isForgotPasswordModalVisible, setForgotPasswordModalVisible] = useState(false);
  
  // Password reset states
  const [isResetScreenVisible, setIsResetScreenVisible] = useState(false);
  const [oobCode, setOobCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const shakeError = () => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true })
    ]).start();
  };

  const handleLogin = async () => {
    try {
      const response = await fetch(SIGN_IN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          returnSecureToken: true,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setErrorMessage('');
        Alert.alert('Success', 'Logged in successfully!');
        onLogin();
      } else {
        setErrorMessage(data.error.message.replace(/_/g, ' ').toLowerCase());
        shakeError();
      }
    } catch (error) {
      setErrorMessage('Something went wrong. Please try again.');
      shakeError();
    }
  };

  const sendPasswordResetEmail = async () => {
    const registeredEmail = '211400131@gift.edu.pk'; // Fixed email address
    
    try {
      const response = await fetch(PASSWORD_RESET_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: "PASSWORD_RESET",
          email: registeredEmail,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert(
          'Success', 
          `Password reset link has been sent to ${registeredEmail}. Please check your inbox.`
        );
        setForgotPasswordModalVisible(false);
      } else {
        Alert.alert('Error', data.error.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  const handleResetPassword = async () => {
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    try {
      const response = await fetch(CONFIRM_RESET_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          oobCode,
          newPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        Alert.alert('Success', 'Password reset successfully! You can now login with your new password.');
        setIsResetScreenVisible(false);
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', data.error.message);
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    }
  };

  return (
    <ImageBackground
      source={{
        uri: 'https://wallpapers.com/images/hd/4k-bmw-white-car-rnxr2cj66ej4xly1.jpg',
      }}
      style={styles.background}
    >
      <LinearGradient colors={['rgba(0,0,0,0.6)', 'transparent']} style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.header}>Welcome Back</Text>
          <Text style={styles.subHeader}>Sign in to continue</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor="#aaa"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
          />
          
        <View style={styles.passwordContainer}>
  <TextInput
    style={styles.passwordInput}
    placeholder="Password"
    placeholderTextColor="#aaa"
    value={password}
    onChangeText={setPassword}
    secureTextEntry={!showPassword}
  />
  <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
    <Icon 
      name={showPassword ? 'visibility' : 'visibility-off'} 
      size={24} 
      color="#666" 
    />
  </TouchableOpacity>
</View>

          {errorMessage ? (
            <Animated.View 
              style={[
                styles.errorContainer,
                { transform: [{ translateX: shakeAnimation }] }
              ]}
            >
              <Icon name="error-outline" size={20} color="#ff6b6b" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </Animated.View>
          ) : null}
          
          <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
            <Text style={styles.loginButtonText}>Log In</Text>
          </TouchableOpacity>
          
          <TouchableOpacity onPress={() => setForgotPasswordModalVisible(true)}>
            <Text style={styles.forgotPassword}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Forgot Password Modal */}
      <Modal
        visible={isForgotPasswordModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setForgotPasswordModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Forgot Password</Text>
            <Text style={styles.modalText}>
              A password reset link will be sent to your registered email address: 
              <Text style={{fontWeight: 'bold'}}> 211400131@gift.edu.pk</Text>
            </Text>
            
            <TouchableOpacity style={styles.modalButton} onPress={sendPasswordResetEmail}>
              <Text style={styles.modalButtonText}>Send Reset Link</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, {backgroundColor: '#f44336'}]}
              onPress={() => setForgotPasswordModalVisible(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Password Reset Screen */}
      <Modal
        visible={isResetScreenVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setIsResetScreenVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalHeader}>Reset Password</Text>
            <Text style={styles.modalText}>Enter your new password:</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="New Password"
              placeholderTextColor="#aaa"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Confirm Password"
              placeholderTextColor="#aaa"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
            
            <TouchableOpacity 
              style={styles.modalButton} 
              onPress={handleResetPassword}
            >
              <Text style={styles.modalButtonText}>Update Password</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modalButton, {backgroundColor: '#f44336'}]}
              onPress={() => setIsResetScreenVisible(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: 'cover',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    backgroundColor: 'rgba(106, 17, 209, 0.1)',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  header: {
    fontSize: 30,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#fff',
    marginBottom: 10,
  },
  subHeader: {
    fontSize: 16,
    textAlign: 'center',
    color: '#ddd',
    marginBottom: 24,
  },
  input: {
    height: 50,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  loginButton: {
    backgroundColor: '#6a11cb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  forgotPassword: {
    textAlign: 'center',
    color: '#6a11cb',
    fontSize: 16,
    marginTop: 8,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffebee',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#ff6b6b',
  },
  errorText: {
    color: '#d32f2f',
    marginLeft: 8,
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '80%',
    alignItems: 'center',
  },
  modalHeader: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
    marginBottom: 24,
  },
  modalInput: {
    height: 50,
    width: '100%',
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  modalButton: {
    backgroundColor: '#6a11cb',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
    width: '100%',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  passwordContainer: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#f9f9f9',
  borderRadius: 12,
  borderWidth: 1,
  borderColor: '#ddd',
  paddingHorizontal: 16,
  marginBottom: 16,
},
passwordInput: {
  flex: 1,
  height: 50,
  fontSize: 16,
  color: 'black',
},

});

export default SignInScreen;
