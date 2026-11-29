
import React, { useState } from 'react';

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

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !password) {
      Alert.alert(
        'Erreur',
        'Veuillez remplir tous les champs.'
      );
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        'Mot de passe invalide',
        'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    try {
      setLoading(true);

      const response = await fetch(
        'http://192.168.0.166:5001/api/auth/register',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            full_name: fullName.trim(),
            email: normalizedEmail,
            password: password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Échec de création',
          data.message || 'Impossible de créer votre compte.'
        );
        return;
      }

      Alert.alert(
        'Compte créé !',
        'Un code de vérification a été envoyé à votre adresse email.',
        [
          {
            text: 'Continuer',
            onPress: () => {
              router.push({
                pathname: '/verify-email',
                params: {
                  email: normalizedEmail,
                },
              });
            },
          },
        ]
      );

    } catch (error) {
      console.log('Erreur Register:', error);

      Alert.alert(
        'Erreur de connexion',
        'Impossible de contacter le serveur. Vérifiez votre connexion.'
      );

    } finally {
      setLoading(false);
    }
  };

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

        {/* HERO */}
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
              START YOUR JOURNEY
            </Text>

            <Text style={styles.heroTitle}>
              Become{'\n'}
              <Text style={styles.heroHighlight}>
                Stronger.
              </Text>
            </Text>

            <Text style={styles.heroDescription}>
              Create your account and reach your goals.
            </Text>

            <View style={styles.limeLine} />
          </View>

          <View style={styles.heroBottom}>
            <View style={styles.dotActive} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </ImageBackground>

        {/* REGISTER FORM */}
        <View style={styles.formContainer}>

          <View style={styles.formHeader}>
            <Text style={styles.welcome}>
              Create Account
            </Text>

            <Text style={styles.description}>
              Rejoignez SportTrack et commencez votre parcours sportif.
            </Text>
          </View>

          {/* FULL NAME */}
          <Text style={styles.label}>
            NOM COMPLET
          </Text>

          <View style={styles.inputContainer}>
            <Text style={styles.inputIcon}>♙</Text>

            <TextInput
              style={styles.input}
              placeholder="Votre nom complet"
              placeholderTextColor="#94A3B8"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="next"
            />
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
              placeholder="Minimum 8 caractères"
              placeholderTextColor="#94A3B8"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              value={password}
              onChangeText={setPassword}
              editable={!loading}
              returnKeyType="go"
              onSubmitEditing={handleRegister}
            />

            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              <Text style={styles.eyeText}>
                {showPassword ? 'Masquer' : 'Voir'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.passwordHint}>
            Minimum 8 caractères pour votre sécurité.
          </Text>

          {/* REGISTER BUTTON */}
          <TouchableOpacity
            style={[
              styles.registerButton,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleRegister}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.registerButtonText}>
                  Créer mon compte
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

          {/* LOGIN */}
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.replace('/')}
            disabled={loading}
          >
            <Text style={styles.loginText}>
              J'ai déjà un compte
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

  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },

  // HERO

  hero: {
    height: 340,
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
    fontSize: 40,
    lineHeight: 46,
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
    marginTop: 17,
  },

  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 24,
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
    paddingTop: 27,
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
    marginBottom: 23,
  },

  welcome: {
    color: '#101D3A',
    fontSize: 27,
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
    height: 55,
    borderWidth: 1,
    borderColor: '#E5EAF2',
    borderRadius: 15,
    backgroundColor: '#F8FAFD',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginBottom: 17,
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

  passwordHint: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: -8,
    marginBottom: 20,
  },

  // BUTTONS

  registerButton: {
    height: 56,
    backgroundColor: '#2864F0',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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

  registerButtonText: {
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
    marginVertical: 21,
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

  loginButton: {
    height: 52,
    borderWidth: 1.5,
    borderColor: '#2864F0',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },

  loginText: {
    color: '#2864F0',
    fontSize: 14,
    fontWeight: '900',
  },

  // FOOTER

  footerContainer: {
    alignItems: 'center',
    marginTop: 25,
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
