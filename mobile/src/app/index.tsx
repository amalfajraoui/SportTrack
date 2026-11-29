
import React, { useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  ImageBackground,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';

const API_URL = 'http://192.168.0.166:5001/api';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Vérifier la session existante
  useEffect(() => {
    const checkLogin = async () => {
      try {
        const token = await SecureStore.getItemAsync('userToken');

        if (!token) {
          return;
        }

        const response = await fetch(
          `${API_URL}/users/me`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          router.replace('/dashboard');
          return;
        }

        if (
          response.status === 401 ||
          response.status === 403
        ) {
          await SecureStore.deleteItemAsync('userToken');
        }

      } catch (error) {
        console.log('Erreur vérification session:', error);
      } finally {
        setCheckingAuth(false);
      }
    };

    checkLogin();
  }, []);

  // Connexion
  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert(
        'Erreur',
        'Veuillez remplir tous les champs.'
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password: password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Échec de connexion',
          data.message || 'Email ou mot de passe incorrect.'
        );
        return;
      }

      if (!data.token || !data.user) {
        Alert.alert(
          'Erreur',
          'Réponse du serveur invalide.'
        );
        return;
      }

      await SecureStore.setItemAsync(
        'userToken',
        data.token
      );

      router.replace('/dashboard');

    } catch (error) {
      console.log('Erreur Login:', error);

      Alert.alert(
        'Erreur de connexion',
        'Impossible de contacter le serveur. Vérifiez votre connexion.'
      );

    } finally {
      setLoading(false);
    }
  };

  // Écran de chargement
  if (checkingAuth) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar style="dark" />

        <ActivityIndicator
          size="large"
          color="#2864F0"
        />

        <Text style={styles.loadingText}>
          Vérification de votre session...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >

        {/* HERO SECTION */}
        <ImageBackground
          source={{
            uri: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1200&q=85',
          }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <View style={styles.overlay} />

          <View style={styles.heroTop}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>S</Text>
            </View>

            <Text style={styles.brandName}>
              SPORTTRACK
            </Text>
          </View>

          <View style={styles.heroContent}>
            <Text style={styles.heroTag}>
              YOUR FITNESS JOURNEY
            </Text>

            <Text style={styles.heroTitle}>
              Move Your{'\n'}
              <Text style={styles.heroHighlight}>
                Limits.
              </Text>
            </Text>

            <Text style={styles.heroDescription}>
              Every step brings you closer to your goals.
            </Text>

            <View style={styles.limeLine} />
          </View>

          <View style={styles.heroBottom}>
            <View style={styles.dotActive} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </ImageBackground>

        {/* LOGIN FORM */}
        <View style={styles.formContainer}>

          <View style={styles.formHeader}>
            <Text style={styles.welcome}>
              Welcome Back!
            </Text>

            <Text style={styles.description}>
              Connectez-vous pour continuer votre parcours sportif.
            </Text>
          </View>

          {/* EMAIL */}
          <Text style={styles.label}>
            ADRESSE E-MAIL
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>✉</Text>

            <TextInput
              style={styles.input}
              placeholder="exemple@email.com"
              placeholderTextColor="#94A3B8"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
              editable={!loading}
              returnKeyType="next"
            />
          </View>

          {/* PASSWORD */}
          <Text style={styles.label}>
            MOT DE PASSE
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>♙</Text>

            <TextInput
              style={styles.input}
              placeholder="Votre mot de passe"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              value={password}
              onChangeText={setPassword}
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={handleLogin}
            />

            <TouchableOpacity
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading}
              style={styles.eyeButton}
            >
              <Text style={styles.eyeText}>
                {showPassword ? 'Masquer' : 'Voir'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* FORGOT PASSWORD */}
          <TouchableOpacity
            style={styles.forgotPasswordContainer}
            onPress={() => router.push('/forgot-password')}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text style={styles.forgotPasswordText}>
              Mot de passe oublié ?
            </Text>
          </TouchableOpacity>

          {/* LOGIN BUTTON */}
          <TouchableOpacity
            style={[
              styles.loginButton,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.loginButtonText}>
                  Se connecter
                </Text>

                <Text style={styles.buttonArrow}>
                  →
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* SEPARATOR */}
          <View style={styles.separator}>
            <View style={styles.separatorLine} />
            <Text style={styles.orText}>OU</Text>
            <View style={styles.separatorLine} />
          </View>

          {/* REGISTER */}
          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => router.push('/register')}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Text style={styles.registerText}>
              Créer un compte
            </Text>
          </TouchableOpacity>

          {/* FOOTER */}
          <View style={styles.footerContainer}>
            <Text style={styles.footer}>
              SPORTTRACK © 2026
            </Text>

            <View style={styles.footerLine} />
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },

  loadingScreen: {
    flex: 1,
    backgroundColor: '#F3F6FC',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    color: '#101D3A',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 15,
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },

  // HERO

  hero: {
    height: 370,
    backgroundColor: '#101D3A',
    paddingHorizontal: 25,
    paddingTop: 60,
    justifyContent: 'space-between',
  },

  heroImage: {
    resizeMode: 'cover',
  },

  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 23, 48, 0.72)',
  },

  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  logoBadge: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#B9F36B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: '#101D3A',
    fontSize: 29,
    fontWeight: '900',
  },

  brandName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 3,
  },

  heroContent: {
    marginBottom: 5,
  },

  heroTag: {
    color: '#B9F36B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2.5,
    marginBottom: 12,
  },

  heroTitle: {
    color: '#FFFFFF',
    fontSize: 43,
    lineHeight: 49,
    fontWeight: '900',
  },

  heroHighlight: {
    color: '#B9F36B',
  },

  heroDescription: {
    color: '#E2E8F0',
    fontSize: 12,
    marginTop: 12,
  },

  limeLine: {
    width: 48,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#B9F36B',
    marginTop: 18,
  },

  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 25,
  },

  dotActive: {
    width: 24,
    height: 6,
    borderRadius: 5,
    backgroundColor: '#B9F36B',
  },

  dot: {
    width: 6,
    height: 6,
    borderRadius: 5,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },

  // FORM

  formContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    marginTop: -20,
    borderRadius: 27,
    paddingHorizontal: 23,
    paddingTop: 29,
    paddingBottom: 24,
    elevation: 7,
    shadowColor: '#101D3A',
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 6,
    },
  },

  formHeader: {
    marginBottom: 26,
  },

  welcome: {
    color: '#101D3A',
    fontSize: 28,
    fontWeight: '900',
  },

  description: {
    color: '#8491A7',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 8,
  },

  label: {
    color: '#66758D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.3,
    marginBottom: 9,
  },

  inputContainer: {
    height: 57,
    borderWidth: 1,
    borderColor: '#E5EAF2',
    borderRadius: 15,
    backgroundColor: '#F8FAFD',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 21,
  },

  inputIcon: {
    color: '#2864F0',
    fontSize: 20,
    marginRight: 11,
  },

  input: {
    flex: 1,
    height: '100%',
    color: '#101D3A',
    fontSize: 13,
    fontWeight: '600',
  },

  eyeButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },

  eyeText: {
    color: '#2864F0',
    fontSize: 11,
    fontWeight: 'bold',
  },

  // FORGOT PASSWORD

  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginTop: -10,
    marginBottom: 18,
    paddingVertical: 5,
  },

  forgotPasswordText: {
    color: '#2864F0',
    fontSize: 12,
    fontWeight: '800',
  },

  // BUTTONS

  loginButton: {
    height: 57,
    backgroundColor: '#2864F0',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    elevation: 4,
    shadowColor: '#2864F0',
    shadowOpacity: 0.25,
    shadowRadius: 9,
    shadowOffset: {
      width: 0,
      height: 4,
    },
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },

  buttonArrow: {
    color: '#B9F36B',
    fontSize: 23,
    fontWeight: 'bold',
    marginLeft: 12,
  },

  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 23,
  },

  separatorLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E9EDF4',
  },

  orText: {
    color: '#A0AABB',
    fontSize: 10,
    fontWeight: 'bold',
    marginHorizontal: 14,
  },

  registerButton: {
    height: 54,
    borderWidth: 1.5,
    borderColor: '#2864F0',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  registerText: {
    color: '#2864F0',
    fontSize: 14,
    fontWeight: '900',
  },

  // FOOTER

  footerContainer: {
    alignItems: 'center',
    marginTop: 27,
  },

  footer: {
    color: '#A2AEC0',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
  },

  footerLine: {
    width: 35,
    height: 3,
    borderRadius: 5,
    backgroundColor: '#B9F36B',
    marginTop: 10,
  },
});
