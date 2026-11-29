
import React, { useState } from 'react';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';

import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';

const API_URL = 'http://192.168.0.166:5001/api';

const ACTIVITY_TYPES = [
  { id: 1, name: 'Course', emoji: '🏃' },
  { id: 2, name: 'Marche', emoji: '🚶' },
  { id: 3, name: 'Vélo', emoji: '🚴' },
  { id: 4, name: 'Natation', emoji: '🏊' },
  { id: 5, name: 'Fitness', emoji: '🏋️' },
];

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getLocalTime = () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');

  return `${hours}:${minutes}`;
};

export default function AddActivityScreen() {
  const [selectedType, setSelectedType] = useState<number>(1);

  const [activityDate, setActivityDate] = useState(getLocalDate());
  const [activityTime, setActivityTime] = useState(getLocalTime());

  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [comment, setComment] = useState('');

  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Prendre une photo
  const takePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission refusée',
          'Autorise l’accès à la caméra pour prendre une photo.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Camera error:', error);
      Alert.alert('Erreur', 'Impossible d’ouvrir la caméra.');
    }
  };

  // Choisir une photo
  const choosePhoto = async () => {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission refusée',
          'Autorise l’accès à la galerie pour choisir une photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Gallery error:', error);
      Alert.alert('Erreur', 'Impossible d’ouvrir la galerie.');
    }
  };

  // Menu photo
  const selectPhoto = () => {
    Alert.alert(
      'Photo de l’activité',
      'Choisis une option',
      [
        {
          text: 'Prendre une photo',
          onPress: takePhoto,
        },
        {
          text: 'Choisir depuis la galerie',
          onPress: choosePhoto,
        },
        {
          text: 'Annuler',
          style: 'cancel',
        },
      ]
    );
  };

  // Enregistrer une activité
  const handleSave = async () => {
    if (
      !selectedType ||
      !activityDate.trim() ||
      !activityTime.trim() ||
      !duration.trim()
    ) {
      Alert.alert(
        'Champs obligatoires',
        'Choisis un type, une date, une heure et une durée.'
      );
      return;
    }

    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
      !dateRegex.test(activityDate) ||
      !timeRegex.test(activityTime)
    ) {
      Alert.alert(
        'Erreur',
        'Vérifie le format de la date et de l’heure.'
      );
      return;
    }

    const [year, month, day] = activityDate.split('-').map(Number);
    const dateCheck = new Date(year, month - 1, day);

    if (
      dateCheck.getFullYear() !== year ||
      dateCheck.getMonth() !== month - 1 ||
      dateCheck.getDate() !== day
    ) {
      Alert.alert('Erreur', 'La date est invalide.');
      return;
    }

    const durationNumber = Number(duration);

    if (
      !Number.isInteger(durationNumber) ||
      durationNumber <= 0
    ) {
      Alert.alert(
        'Erreur',
        'La durée doit être un nombre entier positif.'
      );
      return;
    }

    const distanceNumber = distance.trim()
      ? Number(distance.replace(',', '.'))
      : null;

    if (
      distanceNumber !== null &&
      (!Number.isFinite(distanceNumber) || distanceNumber < 0)
    ) {
      Alert.alert('Erreur', 'La distance est invalide.');
      return;
    }

    const caloriesNumber = calories.trim()
      ? Number(calories)
      : null;

    if (
      caloriesNumber !== null &&
      (!Number.isInteger(caloriesNumber) || caloriesNumber < 0)
    ) {
      Alert.alert(
        'Erreur',
        'Les calories doivent être un entier positif.'
      );
      return;
    }

    try {
      setLoading(true);

      const token = await SecureStore.getItemAsync('userToken');

      if (!token) {
        Alert.alert(
          'Session expirée',
          'Reconnecte-toi à ton compte.'
        );
        router.replace('/');
        return;
      }

      // Création du FormData
      const formData = new FormData();

      formData.append(
        'activity_type_id',
        String(selectedType)
      );

      formData.append(
        'activity_date',
        `${activityDate}T${activityTime}:00`
      );

      formData.append('duration', String(durationNumber));

      formData.append(
        'distance',
        distanceNumber === null ? '' : String(distanceNumber)
      );

      formData.append(
        'calories',
        caloriesNumber === null ? '' : String(caloriesNumber)
      );

      formData.append('comment', comment.trim());

      // Ajouter la photo avec Expo File
      if (photo) {
        const photoFile = new File(photo);
        formData.append('photo', photoFile);
      }

      console.log('PHOTO URI:', photo);
      console.log('FORM DATA READY');
      console.log('API URL:', `${API_URL}/activities`);

      // Envoi au backend
      const response = await expoFetch(
        `${API_URL}/activities`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      console.log('STATUS:', response.status);

      const responseText = await response.text();

      console.log('SERVER RESPONSE:', responseText);

      let data: any;

      try {
        data = JSON.parse(responseText);
      } catch {
        throw new Error(
          'Le serveur a envoyé une réponse invalide.'
        );
      }

      if (!response.ok) {
        Alert.alert(
          'Erreur serveur',
          data.message || 'Impossible d’ajouter l’activité.'
        );
        return;
      }

      Alert.alert(
        'Succès !',
        photo
          ? 'Activité et photo enregistrées avec succès !'
          : 'Activité enregistrée avec succès !',
        [
          {
            text: 'Retour au Dashboard',
            onPress: () => router.replace('/dashboard'),
          },
        ]
      );

      setSelectedType(1);
      setActivityDate(getLocalDate());
      setActivityTime(getLocalTime());
      setDuration('');
      setDistance('');
      setCalories('');
      setComment('');
      setPhoto(null);

    } catch (error) {
      console.error('ERREUR COMPLETE:', error);

      const message =
        error instanceof Error
          ? error.message
          : String(error);

      Alert.alert(
        'Erreur de connexion',
        `Impossible de contacter le serveur.\n\nDétail : ${message}`
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <Text style={styles.brand}>SPORTTRACK</Text>

          <Text style={styles.headerTitle}>
            Nouvelle activité
          </Text>

          <Text style={styles.headerSubtitle}>
            Chaque effort compte. Continue à progresser !
          </Text>
        </View>

        {/* FORM */}
        <View style={styles.form}>
          <Text style={styles.sectionTitle}>
            Type d'activité
          </Text>

          <Text style={styles.sectionDescription}>
            Sélectionne ton activité sportive
          </Text>

          <View style={styles.typesGrid}>
            {ACTIVITY_TYPES.map((type) => {
              const active = selectedType === type.id;

              return (
                <TouchableOpacity
                  key={type.id}
                  style={[
                    styles.typeCard,
                    active && styles.typeCardActive,
                  ]}
                  onPress={() => setSelectedType(type.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.typeEmoji}>
                    {type.emoji}
                  </Text>

                  <Text
                    style={[
                      styles.typeName,
                      active && styles.typeNameActive,
                    ]}
                  >
                    {type.name}
                  </Text>

                  {active && (
                    <Text style={styles.check}>✓</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.sectionTitle}>
            Détails de l'activité
          </Text>

          <Text style={styles.label}>Date *</Text>

          <TextInput
            style={styles.input}
            value={activityDate}
            onChangeText={setActivityDate}
            placeholder="AAAA-MM-JJ"
            placeholderTextColor="#8994A8"
            keyboardType="numbers-and-punctuation"
          />

          <Text style={styles.helperText}>
            Format : AAAA-MM-JJ
          </Text>

          <Text style={styles.label}>Heure *</Text>

          <TextInput
            style={styles.input}
            value={activityTime}
            onChangeText={setActivityTime}
            placeholder="HH:mm"
            placeholderTextColor="#8994A8"
            keyboardType="numbers-and-punctuation"
          />

          <Text style={styles.helperText}>
            Format : HH:mm (24 heures)
          </Text>

          <Text style={styles.label}>
            Durée (minutes) *
          </Text>

          <TextInput
            style={styles.input}
            value={duration}
            onChangeText={setDuration}
            placeholder="Ex : 45"
            placeholderTextColor="#8994A8"
            keyboardType="number-pad"
          />

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.label}>
                Distance (km)
              </Text>

              <TextInput
                style={styles.input}
                value={distance}
                onChangeText={setDistance}
                placeholder="Ex : 5.5"
                placeholderTextColor="#8994A8"
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.halfField}>
              <Text style={styles.label}>
                Calories (kcal)
              </Text>

              <TextInput
                style={styles.input}
                value={calories}
                onChangeText={setCalories}
                placeholder="Ex : 300"
                placeholderTextColor="#8994A8"
                keyboardType="number-pad"
              />
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            Photo de l'activité
          </Text>

          <Text style={styles.sectionDescription}>
            Ajoute une photo pour illustrer ton activité
          </Text>

          <TouchableOpacity
            style={styles.photoButton}
            onPress={selectPhoto}
            activeOpacity={0.85}
          >
            <Text style={styles.photoButtonText}>
              📸 {photo ? 'Changer la photo' : 'Ajouter une photo'}
            </Text>
          </TouchableOpacity>

          {photo && (
            <View style={styles.photoPreviewContainer}>
              <Image
                source={{ uri: photo }}
                style={styles.photoPreview}
                resizeMode="cover"
              />

              <TouchableOpacity
                style={styles.removePhotoButton}
                onPress={() => setPhoto(null)}
              >
                <Text style={styles.removePhotoText}>
                  ✕ Supprimer la photo
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={styles.label}>Commentaire</Text>

          <TextInput
            style={[styles.input, styles.commentInput]}
            value={comment}
            onChangeText={setComment}
            placeholder="Décris ton activité..."
            placeholderTextColor="#8994A8"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[
              styles.saveButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleSave}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#101D3A" />
            ) : (
              <Text style={styles.saveButtonText}>
                Enregistrer l'activité →
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => router.back()}
            disabled={loading}
          >
            <Text style={styles.cancelText}>Annuler</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// STYLES
const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },

  header: {
    backgroundColor: '#101D3A',
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 45,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#263858',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 22,
  },

  backText: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 36,
  },

  brand: {
    color: '#B9F36B',
    fontWeight: '900',
    fontSize: 13,
    letterSpacing: 3,
  },

  headerTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: '900',
    marginTop: 12,
  },

  headerSubtitle: {
    color: '#B7C2D6',
    fontSize: 13,
    marginTop: 8,
  },

  form: {
    padding: 22,
    paddingBottom: 45,
  },

  sectionTitle: {
    color: '#101D3A',
    fontSize: 19,
    fontWeight: '900',
    marginTop: 12,
    marginBottom: 6,
  },

  sectionDescription: {
    color: '#8994A8',
    fontSize: 13,
    marginBottom: 18,
  },

  typesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 25,
  },

  typeCard: {
    width: '47%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 17,
    borderWidth: 1.5,
    borderColor: '#E5EAF3',
    position: 'relative',
  },

  typeCardActive: {
    borderColor: '#2864F0',
    backgroundColor: '#EDF3FF',
  },

  typeEmoji: {
    fontSize: 28,
    marginBottom: 9,
  },

  typeName: {
    color: '#536078',
    fontWeight: '700',
    fontSize: 14,
  },

  typeNameActive: {
    color: '#2864F0',
  },

  check: {
    position: 'absolute',
    top: 12,
    right: 13,
    color: '#2864F0',
    fontSize: 18,
    fontWeight: '900',
  },

  label: {
    color: '#263858',
    fontWeight: '800',
    fontSize: 13,
    marginTop: 17,
    marginBottom: 8,
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E1E7F0',
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 15,
    color: '#101D3A',
    fontSize: 14,
  },

  helperText: {
    color: '#8994A8',
    fontSize: 10,
    marginTop: 6,
  },

  row: {
    flexDirection: 'row',
    gap: 12,
  },

  halfField: {
    flex: 1,
  },

  photoButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#2864F0',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginTop: 8,
  },

  photoButtonText: {
    color: '#2864F0',
    fontSize: 14,
    fontWeight: '900',
  },

  photoPreviewContainer: {
    marginTop: 15,
  },

  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: 16,
  },

  removePhotoButton: {
    padding: 12,
    alignItems: 'center',
  },

  removePhotoText: {
    color: '#E04444',
    fontWeight: '800',
  },

  commentInput: {
    height: 110,
  },

  saveButton: {
    backgroundColor: '#B9F36B',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 28,
  },

  disabledButton: {
    opacity: 0.6,
  },

  saveButtonText: {
    color: '#101D3A',
    fontSize: 15,
    fontWeight: '900',
  },

  cancelButton: {
    alignItems: 'center',
    padding: 16,
  },

  cancelText: {
    color: '#718096',
    fontWeight: '700',
  },
});
