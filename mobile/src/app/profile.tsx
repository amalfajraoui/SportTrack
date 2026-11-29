
import React, { useEffect, useState } from 'react';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';
import {
  View,
  Text,
  Image,
  ImageBackground,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';

const API_URL = 'http://192.168.0.166:5001/api';
const SERVER_URL = 'http://192.168.0.166:5001';

type ModalMode = 'email' | 'verify' | 'password' | 'delete' | null;

export default function ProfileScreen() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(null);

  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [input1, setInput1] = useState('');
  const [input2, setInput2] = useState('');
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const getToken = async () => {
    const token = await SecureStore.getItemAsync('userToken');

    if (!token) {
      router.replace('/');
      throw new Error('Session expirée. Connectez-vous à nouveau.');
    }

    return token;
  };

  // Charger le profil
  const loadProfile = async () => {
    try {
      const token = await getToken();

      const response = await fetch(`${API_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Impossible de charger le profil.');
      }

      const profileUser = data.user || data;

      setUser(profileUser);
      setFullName(profileUser.full_name || '');
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  // اختيار صورة من Galerie
  const pickProfileImage = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission refusée',
          'Autorisez SportTrack à accéder à vos photos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
        setEditing(true);
      }
    } catch {
      Alert.alert('Erreur', 'Impossible d’ouvrir la galerie.');
    }
  };


const saveProfile = async () => {
  const trimmedName = fullName.trim();

  if (!trimmedName) {
    Alert.alert('Erreur', 'Le nom complet est obligatoire.');
    return;
  }

  try {
    setSaving(true);

    const token = await getToken();

    if (!token) {
      throw new Error('Session expirée. Veuillez vous reconnecter.');
    }

    let response: Response;

    if (selectedImage) {
      // رفع الاسم والصورة
      const photoFile = new File(selectedImage.uri);

      const formData = new FormData();

      formData.append('full_name', trimmedName);
      formData.append('photo', photoFile);

      response = await expoFetch(`${API_URL}/users/me`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });
    } else {
      // تعديل الاسم فقط
      response = await fetch(`${API_URL}/users/me`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          full_name: trimmedName,
        }),
      });
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || 'Erreur lors de la modification du profil.'
      );
    }

    if (data.user) {
      setUser(data.user);
      setFullName(data.user.full_name || '');
    } else {
      await loadProfile();
    }

    setSelectedImage(null);
    setEditing(false);

    Alert.alert(
      'Succès',
      'Profil modifié avec succès.'
    );

  } catch (error: any) {
    console.error('SAVE PROFILE ERROR:', error);

    Alert.alert(
      'Erreur',
      error.message || 'Une erreur est survenue.'
    );

  } finally {
    setSaving(false);
  }
};


  // حذف الصورة من الخادم
  const removeProfileImage = () => {
    Alert.alert(
      'Supprimer la photo',
      'Voulez-vous vraiment supprimer votre photo de profil ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setSaving(true);

              const token = await getToken();
              const formData = new FormData();

              formData.append('full_name', user.full_name || '');
              formData.append('remove_photo', 'true');

              const response = await fetch(`${API_URL}/users/me`, {
                method: 'PUT',
                headers: {
                  Authorization: `Bearer ${token}`,
                },
                body: formData,
              });

              const data = await response.json();

              if (!response.ok) {
                throw new Error(data.message || 'Suppression impossible.');
              }

              setUser(data.user);
              setSelectedImage(null);

              Alert.alert('Succès', 'Photo supprimée.');
            } catch (error: any) {
              Alert.alert('Erreur', error.message);
            } finally {
              setSaving(false);
            }
          },
        },
      ]
    );
  };

  // فتح نافذة
  const openModal = (mode: ModalMode) => {
    setInput1('');
    setInput2('');
    setModalMode(mode);
    setModalVisible(true);
  };

  const closeModal = () => {
    if (modalLoading) return;

    setModalVisible(false);
    setModalMode(null);
    setInput1('');
    setInput2('');
  };

  // إرسال طلب تغيير البريد
  const requestEmailChange = async (token: string) => {
    const email = input1.trim().toLowerCase();

    if (!email || !email.includes('@')) {
      Alert.alert('Erreur', 'Veuillez saisir une adresse email valide.');
      return;
    }

    const response = await fetch(`${API_URL}/users/email-change/request`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Impossible d’envoyer le code.');
    }

    setInput1('');
    setModalMode('verify');

    Alert.alert(
      'Code envoyé',
      'Consultez votre nouvelle adresse email pour récupérer le code de vérification.'
    );
  };

  // تأكيد تغيير البريد
  const verifyEmailChange = async (token: string) => {
    const code = input1.trim();

    if (!/^\d{6}$/.test(code)) {
      Alert.alert('Erreur', 'Le code doit contenir 6 chiffres.');
      return;
    }

    const response = await fetch(`${API_URL}/users/email-change/verify`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Code incorrect.');
    }

    if (data.user) {
      setUser(data.user);
    } else {
      await loadProfile();
    }

    setModalVisible(false);
    setModalMode(null);
    setInput1('');

    Alert.alert('Succès', 'Votre adresse email a été modifiée.');
  };

  // تغيير كلمة السر
  const changePassword = async (token: string) => {
    if (!input1 || !input2) {
      Alert.alert('Erreur', 'Remplissez les deux champs.');
      return;
    }

    if (input2.length < 8) {
      Alert.alert(
        'Erreur',
        'Le nouveau mot de passe doit contenir au moins 8 caractères.'
      );
      return;
    }

    const response = await fetch(`${API_URL}/users/password`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        current_password: input1,
        new_password: input2,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Impossible de changer le mot de passe.');
    }

    setModalVisible(false);
    setModalMode(null);
    setInput1('');
    setInput2('');

    Alert.alert('Succès', 'Mot de passe modifié avec succès.');
  };

  // حذف الحساب
  const deleteAccount = async (token: string) => {
    if (!input1) {
      Alert.alert('Erreur', 'Saisissez votre mot de passe.');
      return;
    }

    const response = await fetch(`${API_URL}/users/me`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        current_password: input1,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Impossible de supprimer le compte.');
    }

    await SecureStore.deleteItemAsync('userToken');

    setModalVisible(false);
    setModalMode(null);

    Alert.alert('Compte supprimé', 'Votre compte a été supprimé.', [
      {
        text: 'OK',
        onPress: () => router.replace('/'),
      },
    ]);
  };

  // تنفيذ العملية حسب النافذة المفتوحة
  const submitModal = async () => {
    try {
      setModalLoading(true);
      const token = await getToken();

      if (modalMode === 'email') {
        await requestEmailChange(token);
      } else if (modalMode === 'verify') {
        await verifyEmailChange(token);
      } else if (modalMode === 'password') {
        await changePassword(token);
      } else if (modalMode === 'delete') {
        await deleteAccount(token);
      }
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setModalLoading(false);
    }
  };

  // Déconnexion
  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment quitter votre compte ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            await SecureStore.deleteItemAsync('userToken');
            router.replace('/');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <StatusBar style="light" />
        <ActivityIndicator size="large" color="#B9F36B" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.loading}>
        <StatusBar style="light" />
        <Text style={styles.loadingText}>
          Impossible de charger le profil.
        </Text>
        <TouchableOpacity onPress={() => router.replace('/dashboard')}>
          <Text style={styles.backLink}>Retour au Dashboard</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const initial =
    user.full_name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  const profileImageUri = selectedImage?.uri
    ? selectedImage.uri
    : user.profile_image
      ? user.profile_image.startsWith('http')
        ? user.profile_image
        : `${SERVER_URL}${user.profile_image}`
      : null;

  const createdDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString('fr-FR')
    : 'Non disponible';

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <ImageBackground
          source={{
            uri: 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?w=1200&q=85',
          }}
          style={styles.cover}
          imageStyle={styles.coverImage}
        >
          <View style={styles.overlay} />

          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.replace('/dashboard')}
            >
              <Text style={styles.backArrow}>‹</Text>
              <Text style={styles.backText}>Dashboard</Text>
            </TouchableOpacity>

            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>S</Text>
            </View>
          </View>

          <View style={styles.coverContent}>
            <Text style={styles.coverTag}>YOUR FITNESS JOURNEY</Text>
            <Text style={styles.coverTitle}>
              Stronger{'\n'}Every Day.
            </Text>
            <View style={styles.limeLine} />
          </View>
        </ImageBackground>

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarBorder}>
              <TouchableOpacity
                style={styles.avatar}
                onPress={pickProfileImage}
                activeOpacity={0.8}
              >
                {profileImageUri ? (
                  <Image
                    source={{ uri: profileImageUri }}
                    style={styles.avatarImage}
                  />
                ) : (
                  <Text style={styles.avatarText}>{initial}</Text>
                )}
              </TouchableOpacity>

              <View style={styles.onlineDot} />
            </View>

            <View style={styles.memberBadge}>
              <Text style={styles.memberStar}>★</Text>
              <Text style={styles.memberText}>MEMBER</Text>
            </View>
          </View>

          <Text style={styles.name}>
            {user.full_name || 'Utilisateur SportTrack'}
          </Text>

          <Text style={styles.memberSubtitle}>SPORTTRACK ATHLETE</Text>

          <TouchableOpacity
            style={styles.editProfileButton}
            onPress={() => {
              setFullName(user.full_name || '');
              setEditing(true);
            }}
          >
            <Text style={styles.editProfileButtonText}>
              ✎ Modifier le profil
            </Text>
          </TouchableOpacity>

          <View style={styles.photoActions}>
            <TouchableOpacity onPress={pickProfileImage}>
              <Text style={styles.photoActionText}>＋ Ajouter / changer photo</Text>
            </TouchableOpacity>

            {user.profile_image && (
              <TouchableOpacity onPress={removeProfileImage}>
                <Text style={styles.removePhotoText}>Supprimer</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Informations personnelles</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoIconBlue}>
              <Text style={styles.infoIconText}>♙</Text>
            </View>

            <View style={styles.infoDetails}>
              <Text style={styles.infoLabel}>NOM COMPLET</Text>

              {editing ? (
                <TextInput
                  style={styles.nameInput}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="Entrez votre nom"
                  placeholderTextColor="#94A0B2"
                />
              ) : (
                <Text style={styles.infoValue}>
                  {user.full_name || 'Non disponible'}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconGreen}>
              <Text style={styles.infoIconText}>✉</Text>
            </View>

            <View style={styles.infoDetails}>
              <Text style={styles.infoLabel}>ADRESSE EMAIL</Text>
              <Text style={styles.infoValue}>{user.email}</Text>
            </View>

            <View
              style={[
                styles.checkBadge,
                !user.email_verified && styles.unverifiedBadge,
              ]}
            >
              <Text
                style={[
                  styles.checkText,
                  !user.email_verified && styles.unverifiedText,
                ]}
              >
                {user.email_verified ? '✓' : '!'}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconBlue}>
              <Text style={styles.infoIconText}>◷</Text>
            </View>

            <View style={styles.infoDetails}>
              <Text style={styles.infoLabel}>DATE DE CRÉATION</Text>
              <Text style={styles.infoValue}>{createdDate}</Text>
            </View>
          </View>

          {editing && (
            <View style={styles.editButtons}>
              <TouchableOpacity
                style={[styles.saveButton, saving && styles.disabledButton]}
                onPress={saveProfile}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#101D3A" />
                ) : (
                  <Text style={styles.saveButtonText}>✓ Enregistrer</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setFullName(user.full_name || '');
                  setSelectedImage(null);
                  setEditing(false);
                }}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Annuler</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>Sécurité et compte</Text>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => openModal('email')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>✉</Text>
            </View>
            <View style={styles.actionDetails}>
              <Text style={styles.actionTitle}>Changer mon email</Text>
              <Text style={styles.actionSubtitle}>
                Vérification par code OTP
              </Text>
            </View>
            <Text style={styles.actionArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => openModal('password')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>⌑</Text>
            </View>
            <View style={styles.actionDetails}>
              <Text style={styles.actionTitle}>Changer mot de passe</Text>
              <Text style={styles.actionSubtitle}>
                Sécurisez votre compte
              </Text>
            </View>
            <Text style={styles.actionArrow}>›</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Espace personnel</Text>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.replace('/dashboard')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>⌂</Text>
            </View>
            <View style={styles.actionDetails}>
              <Text style={styles.actionTitle}>Mon Dashboard</Text>
              <Text style={styles.actionSubtitle}>
                Consultez vos activités et statistiques
              </Text>
            </View>
            <Text style={styles.actionArrow}>›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
          >
            <Text style={styles.logoutIcon}>↪</Text>
            <Text style={styles.logoutText}>Déconnexion</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteAccountButton}
            onPress={() => openModal('delete')}
          >
            <Text style={styles.deleteAccountText}>Supprimer mon compte</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>SPORTTRACK © 2026</Text>
      </ScrollView>

      {/* MODAL POUR LES OPERATIONS DU COMPTE */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeModal}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {modalMode === 'email' && 'Changer mon email'}
              {modalMode === 'verify' && 'Vérifier mon nouvel email'}
              {modalMode === 'password' && 'Changer mot de passe'}
              {modalMode === 'delete' && 'Supprimer mon compte'}
            </Text>

            <Text style={styles.modalDescription}>
              {modalMode === 'email' &&
                'Saisissez votre nouvelle adresse email. Un code de vérification sera envoyé.'}
              {modalMode === 'verify' &&
                'Saisissez le code à 6 chiffres reçu sur votre nouvelle adresse email.'}
              {modalMode === 'password' &&
                'Saisissez votre mot de passe actuel puis votre nouveau mot de passe.'}
              {modalMode === 'delete' &&
                'Cette action est définitive. Confirmez votre mot de passe pour supprimer votre compte.'}
            </Text>

            {modalMode === 'email' && (
              <TextInput
                style={styles.modalInput}
                placeholder="Nouvelle adresse email"
                placeholderTextColor="#94A0B2"
                keyboardType="email-address"
                autoCapitalize="none"
                value={input1}
                onChangeText={setInput1}
              />
            )}

            {modalMode === 'verify' && (
              <TextInput
                style={styles.modalInput}
                placeholder="Code à 6 chiffres"
                placeholderTextColor="#94A0B2"
                keyboardType="number-pad"
                maxLength={6}
                value={input1}
                onChangeText={setInput1}
              />
            )}

            {(modalMode === 'password' || modalMode === 'delete') && (
              <TextInput
                style={styles.modalInput}
                placeholder="Mot de passe actuel"
                placeholderTextColor="#94A0B2"
                secureTextEntry
                value={input1}
                onChangeText={setInput1}
              />
            )}

            {modalMode === 'password' && (
              <TextInput
                style={styles.modalInput}
                placeholder="Nouveau mot de passe (8 caractères minimum)"
                placeholderTextColor="#94A0B2"
                secureTextEntry
                value={input2}
                onChangeText={setInput2}
              />
            )}

            <TouchableOpacity
              style={[
                styles.modalSubmit,
                modalMode === 'delete' && styles.modalDelete,
              ]}
              onPress={submitModal}
              disabled={modalLoading}
            >
              {modalLoading ? (
                <ActivityIndicator color="#101D3A" />
              ) : (
                <Text style={styles.modalSubmitText}>
                  {modalMode === 'email' && 'Envoyer le code'}
                  {modalMode === 'verify' && 'Vérifier le code'}
                  {modalMode === 'password' && 'Modifier le mot de passe'}
                  {modalMode === 'delete' && 'Confirmer la suppression'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancel}
              onPress={closeModal}
              disabled={modalLoading}
            >
              <Text style={styles.modalCancelText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },
  scrollContent: {
    paddingBottom: 30,
  },
  loading: {
    flex: 1,
    backgroundColor: '#101D3A',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 15,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 14,
  },
  backLink: {
    color: '#B9F36B',
    fontWeight: 'bold',
  },
  cover: {
    height: 320,
    backgroundColor: '#101D3A',
    paddingHorizontal: 23,
    paddingTop: 60,
  },
  coverImage: {
    resizeMode: 'cover',
  },
  overlay: {
  ...StyleSheet.absoluteFill,
  backgroundColor: 'rgba(10, 23, 48, 0.66)',
},
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },
  backArrow: {
    color: '#FFFFFF',
    fontSize: 26,
    marginRight: 7,
    marginTop: -3,
  },
  backText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  logoBadge: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#B9F36B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#101D3A',
    fontSize: 27,
    fontWeight: '900',
  },
  coverContent: {
    marginTop: 65,
  },
  coverTag: {
    color: '#B9F36B',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  coverTitle: {
    color: '#FFFFFF',
    fontSize: 39,
    lineHeight: 44,
    fontWeight: '900',
    marginTop: 12,
  },
  limeLine: {
    width: 48,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#B9F36B',
    marginTop: 17,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: -35,
    borderRadius: 25,
    padding: 22,
    elevation: 5,
    shadowColor: '#101D3A',
    shadowOpacity: 0.09,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 5 },
  },
  profileTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  avatarBorder: {
    width: 91,
    height: 91,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: '#B9F36B',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -55,
    backgroundColor: '#FFFFFF',
  },
  avatar: {
    width: 77,
    height: 77,
    borderRadius: 40,
    backgroundColor: '#2864F0',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 40,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 35,
    fontWeight: 'bold',
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 5,
    width: 18,
    height: 18,
    borderRadius: 10,
    backgroundColor: '#B9F36B',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  memberBadge: {
    backgroundColor: '#EEF7E1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  memberStar: {
    color: '#669A29',
    fontSize: 13,
  },
  memberText: {
    color: '#669A29',
    fontWeight: 'bold',
    fontSize: 10,
    letterSpacing: 1,
  },
  name: {
    color: '#101D3A',
    fontSize: 25,
    fontWeight: '900',
    marginTop: 15,
  },
  memberSubtitle: {
    color: '#8491A7',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginTop: 6,
  },
  editProfileButton: {
    backgroundColor: '#EAF0FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 15,
  },
  editProfileButtonText: {
    color: '#2864F0',
    fontSize: 12,
    fontWeight: 'bold',
  },
  photoActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  photoActionText: {
    color: '#2864F0',
    fontSize: 11,
    fontWeight: 'bold',
  },
  removePhotoText: {
    color: '#D94343',
    fontSize: 11,
    fontWeight: 'bold',
  },
  divider: {
    height: 1,
    backgroundColor: '#E9EDF4',
    marginVertical: 22,
  },
  sectionTitle: {
    color: '#101D3A',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 17,
    marginTop: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  infoIconBlue: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#EAF0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoIconGreen: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#EFF8E3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoIconText: {
    color: '#2864F0',
    fontSize: 22,
  },
  infoDetails: {
    flex: 1,
    marginLeft: 13,
  },
  infoLabel: {
    color: '#94A0B2',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 5,
  },
  infoValue: {
    color: '#172B50',
    fontSize: 14,
    fontWeight: 'bold',
  },
  nameInput: {
    color: '#172B50',
    fontSize: 14,
    fontWeight: 'bold',
    borderBottomWidth: 1,
    borderBottomColor: '#B9F36B',
    paddingVertical: 5,
  },
  checkBadge: {
    backgroundColor: '#EAF7DE',
    width: 25,
    height: 25,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: {
    color: '#669A29',
    fontWeight: 'bold',
  },
  unverifiedBadge: {
    backgroundColor: '#FFF1D6',
  },
  unverifiedText: {
    color: '#B7791F',
  },
  editButtons: {
    marginTop: 10,
    gap: 10,
  },
  saveButton: {
    backgroundColor: '#B9F36B',
    borderRadius: 14,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#101D3A',
    fontSize: 14,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#F1F3F7',
    borderRadius: 14,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#64718A',
    fontSize: 13,
    fontWeight: 'bold',
  },
  settingsSection: {
    marginHorizontal: 22,
    marginTop: 27,
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    marginBottom: 12,
  },
  actionIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: '#EAF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconText: {
    color: '#2864F0',
    fontSize: 25,
  },
  actionDetails: {
    flex: 1,
    marginLeft: 12,
  },
  actionTitle: {
    color: '#101D3A',
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionSubtitle: {
    color: '#8995A8',
    fontSize: 10,
    marginTop: 5,
  },
  actionArrow: {
    color: '#2864F0',
    fontSize: 25,
  },
  logoutButton: {
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FFE0E0',
    borderRadius: 16,
    height: 54,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 17,
    gap: 10,
  },
  logoutIcon: {
    color: '#D94343',
    fontSize: 21,
  },
  logoutText: {
    color: '#D94343',
    fontSize: 14,
    fontWeight: 'bold',
  },
  deleteAccountButton: {
    alignItems: 'center',
    padding: 17,
    marginTop: 8,
  },
  deleteAccountText: {
    color: '#D94343',
    fontSize: 12,
    fontWeight: 'bold',
  },
  footer: {
    textAlign: 'center',
    color: '#A2AEC0',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 30,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8, 18, 40, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
  },
  modalTitle: {
    color: '#101D3A',
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 10,
  },
  modalDescription: {
    color: '#718096',
    fontSize: 12,
    lineHeight: 19,
    marginBottom: 18,
  },
  modalInput: {
    backgroundColor: '#F3F6FC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: '#172B50',
    fontSize: 13,
    marginBottom: 12,
  },
  modalSubmit: {
    backgroundColor: '#B9F36B',
    borderRadius: 13,
    height: 49,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },
  modalDelete: {
    backgroundColor: '#FBDADA',
  },
  modalSubmitText: {
    color: '#101D3A',
    fontWeight: 'bold',
    fontSize: 13,
  },
  modalCancel: {
    height: 43,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  modalCancelText: {
    color: '#718096',
    fontSize: 13,
    fontWeight: 'bold',
  },
});
