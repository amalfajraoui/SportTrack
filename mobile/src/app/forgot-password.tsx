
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
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';

const API_URL = 'http://192.168.0.166:5001/api';

type Step = 'email' | 'code' | 'password';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState<Step>('email');

  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [resetToken, setResetToken] = useState('');

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Envoyer le code par email
  const handleSendCode = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert('Erreur', 'Veuillez saisir votre adresse e-mail.');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: cleanEmail,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Erreur',
          data.message || 'Impossible d’envoyer le code.'
        );
        return;
      }

      setEmail(cleanEmail);
      setStep('code');

      Alert.alert(
        'Code envoyé',
        'Si cette adresse existe, un code de vérification a été envoyé par e-mail. Vérifiez votre boîte de réception.'
      );

    } catch (error) {
      console.log('Erreur envoi code:', error);

      Alert.alert(
        'Erreur réseau',
        'Impossible de contacter le serveur. Vérifiez votre connexion.'
      );

    } finally {
      setLoading(false);
    }
  };

  // Vérifier le code OTP
  const handleVerifyCode = async () => {
    if (!/^\d{6}$/.test(code.trim())) {
      Alert.alert(
        'Code invalide',
        'Veuillez saisir les 6 chiffres du code reçu par e-mail.'
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/verify-reset-code`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email,
            code: code.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Vérification échouée',
          data.message || 'Code incorrect ou expiré.'
        );
        return;
      }

      if (!data.resetToken) {
        Alert.alert(
          'Erreur',
          'Le serveur n’a pas retourné le jeton de réinitialisation.'
        );
        return;
      }

      setResetToken(data.resetToken);
      setStep('password');

    } catch (error) {
      console.log('Erreur vérification code:', error);

      Alert.alert(
        'Erreur réseau',
        'Impossible de contacter le serveur.'
      );

    } finally {
      setLoading(false);
    }
  };

  // Réinitialiser le mot de passe
  const handleResetPassword = async () => {
    if (newPassword.length < 8) {
      Alert.alert(
        'Mot de passe invalide',
        'Le mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        'Erreur',
        'Les deux mots de passe ne correspondent pas.'
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/reset-password`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            resetToken: resetToken,
            newPassword: newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Erreur',
          data.message || 'Impossible de réinitialiser le mot de passe.'
        );
        return;
      }

      Alert.alert(
        'Succès',
        'Votre mot de passe a été réinitialisé. Vous pouvez maintenant vous connecter.',
        [
          {
            text: 'Se connecter',
            onPress: () => router.replace('/'),
          },
        ]
      );

    } catch (error) {
      console.log('Erreur réinitialisation:', error);

      Alert.alert(
        'Erreur réseau',
        'Impossible de contacter le serveur.'
      );

    } finally {
      setLoading(false);
    }
  };

  // Titre selon l'étape
  const getTitle = () => {
    if (step === 'email') return 'Mot de passe oublié ?';
    if (step === 'code') return 'Vérification';
    return 'Nouveau mot de passe';
  };

  const getDescription = () => {
    if (step === 'email') {
      return 'Entrez votre adresse e-mail pour recevoir un code de réinitialisation.';
    }

    if (step === 'code') {
      return `Un code de vérification a été envoyé à ${email}.`;
    }

    return 'Choisissez un nouveau mot de passe sécurisé pour votre compte.';
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              if (step === 'password') {
                setStep('code');
                setResetToken('');
              } else if (step === 'code') {
                setStep('email');
              } else {
                router.back();
              }
            }}
          >
            <Text style={styles.backText}>← Retour</Text>
          </TouchableOpacity>

          <View style={styles.logoBadge}>
            <Text style={styles.logoText}>S</Text>
          </View>

          <Text style={styles.brandName}>SPORTTRACK</Text>
        </View>

        {/* FORM */}
        <View style={styles.formContainer}>
          <View style={styles.iconCircle}>
            <Text style={styles.iconText}>
              {step === 'email' ? '✉' : step === 'code' ? '✓' : '🔒'}
            </Text>
          </View>

          <Text style={styles.title}>
            {getTitle()}
          </Text>

          <Text style={styles.description}>
            {getDescription()}
          </Text>

          {/* STEP INDICATOR */}
          <View style={styles.stepsContainer}>
            <View style={[
              styles.stepLine,
              styles.stepActive,
            ]} />
            <View style={[
              styles.stepLine,
              step !== 'email' && styles.stepActive,
            ]} />
            <View style={[
              styles.stepLine,
              step === 'password' && styles.stepActive,
            ]} />
          </View>

          {/* EMAIL STEP */}
          {step === 'email' && (
            <>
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
                />
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleSendCode}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Envoyer le code →
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {/* OTP STEP */}
          {step === 'code' && (
            <>
              <Text style={styles.label}>
                CODE DE VÉRIFICATION
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>#</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Entrez les 6 chiffres"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={code}
                  onChangeText={(value) =>
                    setCode(value.replace(/[^0-9]/g, ''))
                  }
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleVerifyCode}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Vérifier le code →
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => {
                  setStep('email');
                  setCode('');
                }}
                disabled={loading}
              >
                <Text style={styles.secondaryButtonText}>
                  Modifier l'adresse e-mail
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* NEW PASSWORD STEP */}
          {step === 'password' && (
            <>
              <Text style={styles.label}>
                NOUVEAU MOT DE PASSE
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>🔒</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Minimum 8 caractères"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  editable={!loading}
                />

                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={styles.eyeButton}
                  disabled={loading}
                >
                  <Text style={styles.eyeText}>
                    {showPassword ? 'Masquer' : 'Voir'}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>
                CONFIRMER LE MOT DE PASSE
              </Text>

              <View style={styles.inputContainer}>
                <Text style={styles.inputIcon}>🔒</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Confirmez le mot de passe"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  editable={!loading}
                />

                <TouchableOpacity
                  onPress={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  style={styles.eyeButton}
                  disabled={loading}
                >
                  <Text style={styles.eyeText}>
                    {showConfirmPassword ? 'Masquer' : 'Voir'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleResetPassword}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    Réinitialiser le mot de passe →
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}

          {/* FOOTER */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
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
    paddingBottom: 30,
  },

  header: {
    backgroundColor: '#101D3A',
    alignItems: 'center',
    paddingTop: 65,
    paddingBottom: 65,
  },

  backButton: {
    position: 'absolute',
    top: 55,
    left: 22,
    padding: 10,
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  logoBadge: {
    width: 55,
    height: 55,
    borderRadius: 17,
    backgroundColor: '#B9F36B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoText: {
    color: '#101D3A',
    fontSize: 34,
    fontWeight: '900',
  },

  brandName: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 3,
    marginTop: 13,
  },

  formContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 18,
    marginTop: -30,
    borderRadius: 27,
    paddingHorizontal: 23,
    paddingTop: 30,
    paddingBottom: 25,
    elevation: 7,
    shadowColor: '#101D3A',
    shadowOpacity: 0.09,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 6,
    },
  },

  iconCircle: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: '#EEF3FF',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 20,
  },

  iconText: {
    fontSize: 27,
    color: '#2864F0',
  },

  title: {
    color: '#101D3A',
    fontSize: 25,
    fontWeight: '900',
    textAlign: 'center',
  },

  description: {
    color: '#8491A7',
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 25,
  },

  stepsContainer: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 28,
  },

  stepLine: {
    flex: 1,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#E5EAF2',
  },

  stepActive: {
    backgroundColor: '#2864F0',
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
    marginBottom: 22,
  },

  inputIcon: {
    color: '#2864F0',
    fontSize: 19,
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

  primaryButton: {
    height: 57,
    backgroundColor: '#2864F0',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    elevation: 4,
    shadowColor: '#2864F0',
    shadowOpacity: 0.25,
    shadowRadius: 9,
    shadowOffset: {
      width: 0,
      height: 4,
    },
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },

  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 17,
  },

  secondaryButtonText: {
    color: '#2864F0',
    fontSize: 12,
    fontWeight: '800',
  },

  footer: {
    alignItems: 'center',
    marginTop: 30,
  },

  footerText: {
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
