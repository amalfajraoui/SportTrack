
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
import { router, useLocalSearchParams } from 'expo-router';

const API_URL = 'http://192.168.0.166:5001/api';

export default function VerifyEmailScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleVerify = async () => {
    if (code.length !== 6) {
      Alert.alert(
        'Code invalide',
        'Veuillez saisir le code complet de 6 chiffres.'
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/verify-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
            code,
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

      Alert.alert(
        'Email vérifié !',
        'Votre compte est maintenant activé. Vous pouvez vous connecter.',
        [
          {
            text: 'Se connecter',
            onPress: () => router.replace('/'),
          },
        ]
      );

    } catch (error) {
      console.log('Erreur vérification:', error);

      Alert.alert(
        'Erreur',
        'Impossible de contacter le serveur.'
      );

    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!email) {
      Alert.alert(
        'Erreur',
        'Adresse email introuvable.'
      );
      return;
    }

    try {
      setResending(true);

      const response = await fetch(
        `${API_URL}/auth/resend-code`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        Alert.alert(
          'Erreur',
          data.message || 'Impossible de renvoyer le code.'
        );
        return;
      }

      setCode('');

      Alert.alert(
        'Code envoyé',
        data.message || 'Un nouveau code a été envoyé à votre adresse email.'
      );

    } catch (error) {
      console.log('Erreur renvoi code:', error);

      Alert.alert(
        'Erreur',
        'Impossible de contacter le serveur.'
      );

    } finally {
      setResending(false);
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
              ONE LAST STEP
            </Text>

            <Text style={styles.heroTitle}>
              Verify{'\n'}
              <Text style={styles.heroHighlight}>
                Your Email.
              </Text>
            </Text>

            <Text style={styles.heroDescription}>
              Sécurisez votre compte SportTrack.
            </Text>

            <View style={styles.limeLine} />
          </View>

          <View style={styles.heroBottom}>
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dotActive} />
          </View>
        </ImageBackground>

        {/* VERIFICATION CARD */}
        <View style={styles.formContainer}>

          <View style={styles.emailIconContainer}>
            <Text style={styles.emailIcon}>✉</Text>
            <View style={styles.iconCheck}>
              <Text style={styles.iconCheckText}>✓</Text>
            </View>
          </View>

          <Text style={styles.welcome}>
            Vérification Email
          </Text>

          <Text style={styles.description}>
            Nous avons envoyé un code de vérification à 6 chiffres à :
          </Text>

          <Text style={styles.emailAddress}>
            {email || 'Adresse email inconnue'}
          </Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoIcon}>ⓘ</Text>

            <Text style={styles.infoText}>
              Le code est valable pendant 5 minutes.
            </Text>
          </View>

          {/* CODE INPUT */}
          <Text style={styles.label}>
            CODE DE VÉRIFICATION
          </Text>

          <TextInput
            style={styles.codeInput}
            placeholder="• • • • • •"
            placeholderTextColor="#B7C1D0"
            keyboardType="number-pad"
            maxLength={6}
            value={code}
            onChangeText={(value) =>
              setCode(value.replace(/[^0-9]/g, ''))
            }
            editable={!loading}
            textContentType="oneTimeCode"
            returnKeyType="done"
            onSubmitEditing={handleVerify}
          />

          <Text style={styles.codeHint}>
            Entrez les 6 chiffres reçus par email.
          </Text>

          {/* VERIFY BUTTON */}
          <TouchableOpacity
            style={[
              styles.verifyButton,
              loading && styles.buttonDisabled,
            ]}
            onPress={handleVerify}
            disabled={loading || code.length !== 6}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.verifyButtonText}>
                  Vérifier mon email
                </Text>

                <Text style={styles.buttonArrow}>
                  →
                </Text>
              </>
            )}
          </TouchableOpacity>

          {/* RESEND */}
          <View style={styles.resendContainer}>
            <Text style={styles.resendQuestion}>
              Vous n'avez pas reçu le code ?
            </Text>

            <TouchableOpacity
              onPress={handleResendCode}
              disabled={resending || loading}
              style={styles.resendButton}
            >
              {resending ? (
                <ActivityIndicator
                  size="small"
                  color="#2864F0"
                />
              ) : (
                <Text style={styles.resendText}>
                  Renvoyer le code
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* BACK TO LOGIN */}
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace('/')}
          >
            <Text style={styles.backText}>
              ← Retour à la connexion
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
    height: 330,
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
    backgroundColor: 'rgba(10, 23, 48, 0.74)',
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
    fontSize: 39,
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

  emailIconContainer: {
    width: 67,
    height: 67,
    borderRadius: 22,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    alignSelf: 'center',
  },

  emailIcon: {
    color: '#2864F0',
    fontSize: 31,
  },

  iconCheck: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 23,
    height: 23,
    borderRadius: 12,
    backgroundColor: '#B9F36B',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  iconCheckText: {
    color: '#101D3A',
    fontSize: 12,
    fontWeight: '900',
  },

  welcome: {
    color: '#101D3A',
    fontSize: 25,
    fontWeight: '900',
    textAlign: 'center',
  },

  description: {
    color: '#8491A7',
    fontSize: 12,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 10,
  },

  emailAddress: {
    color: '#2864F0',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 9,
    marginBottom: 20,
  },

  infoBox: {
    backgroundColor: '#F2F8E9',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    gap: 9,
  },

  infoIcon: {
    color: '#669A29',
    fontSize: 18,
    fontWeight: 'bold',
  },

  infoText: {
    color: '#64823D',
    fontSize: 11,
    flex: 1,
  },

  label: {
    color: '#66758D',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.3,
    marginBottom: 12,
    textAlign: 'center',
  },

  codeInput: {
    height: 67,
    borderWidth: 1.5,
    borderColor: '#DCE5F4',
    borderRadius: 16,
    backgroundColor: '#F8FAFD',
    color: '#101D3A',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 12,
    textAlign: 'center',
    paddingLeft: 12,
  },

  codeHint: {
    color: '#94A3B8',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 23,
  },

  // BUTTONS

  verifyButton: {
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
    opacity: 0.55,
  },

  verifyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },

  buttonArrow: {
    color: '#B9F36B',
    fontSize: 23,
    fontWeight: 'bold',
    marginLeft: 12,
  },

  resendContainer: {
    alignItems: 'center',
    marginTop: 25,
  },

  resendQuestion: {
    color: '#8491A7',
    fontSize: 11,
  },

  resendButton: {
    padding: 10,
    minHeight: 38,
    justifyContent: 'center',
  },

  resendText: {
    color: '#2864F0',
    fontSize: 13,
    fontWeight: '900',
  },

  backButton: {
    alignItems: 'center',
    marginTop: 10,
    padding: 10,
  },

  backText: {
    color: '#66758D',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // FOOTER

  footerContainer: {
    alignItems: 'center',
    marginTop: 22,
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
