
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';

import { router, useLocalSearchParams } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as ImagePicker from 'expo-image-picker';
import { StatusBar } from 'expo-status-bar';
import { File } from 'expo-file-system';
import { fetch as expoFetch } from 'expo/fetch';

const API_URL = 'http://192.168.0.166:5001/api';
const SERVER_URL = 'http://192.168.0.166:5001';

type Activity = {
  id: number;
  activity_type_id: number;
  activity_type: string;
  activity_date: string;
  duration: number;
  distance: number | null;
  calories: number | null;
  comment: string | null;
  photo_url?: string | null;
};

const activityTypes = [
  { id: 1, name: 'Course', icon: '🏃' },
  { id: 2, name: 'Marche', icon: '🚶' },
  { id: 3, name: 'Vélo', icon: '🚴' },
  { id: 4, name: 'Natation', icon: '🏊' },
  { id: 5, name: 'Fitness', icon: '💪' },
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

// تحويل مسار الصورة إلى رابط كامل
const getPhotoUrl = (photoUrl: string | null | undefined) => {
  if (!photoUrl) return null;

  if (
    photoUrl.startsWith('http://') ||
    photoUrl.startsWith('https://') ||
    photoUrl.startsWith('file://') ||
    photoUrl.startsWith('content://')
  ) {
    return photoUrl;
  }

  return `${SERVER_URL}${photoUrl.startsWith('/') ? '' : '/'}${photoUrl}`;
};

export default function EditActivityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedType, setSelectedType] = useState(1);
  const [activityDate, setActivityDate] = useState(getLocalDate());
  const [activityTime, setActivityTime] = useState(getLocalTime());

  const [duration, setDuration] = useState('');
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [comment, setComment] = useState('');

  // الصورة الحالية أو الصورة الجديدة المختارة
  const [photo, setPhoto] = useState<string | null>(null);

  // هل كانت توجد صورة قبل التعديل؟
  const [hadOriginalPhoto, setHadOriginalPhoto] = useState(false);

  // تحميل النشاط
  useEffect(() => {
    loadActivity();
  }, [id]);

  const loadActivity = async () => {
    try {
      if (!id) {
        throw new Error('Identifiant de l’activité introuvable.');
      }

      const token = await SecureStore.getItemAsync('userToken');

      if (!token) {
        router.replace('/');
        return;
      }

      const response = await fetch(`${API_URL}/activities`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        await SecureStore.deleteItemAsync('userToken');
        router.replace('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Impossible de charger les activités.'
        );
      }

      const list: Activity[] = Array.isArray(data)
        ? data
        : data.activities || data.data || [];

      const activity = list.find(
        item => String(item.id) === String(id)
      );

      if (!activity) {
        throw new Error('Cette activité est introuvable.');
      }

      setSelectedType(Number(activity.activity_type_id));

      // معالجة التاريخ
      const dateString = String(activity.activity_date);
      const datePart = dateString.substring(0, 10);

      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        setActivityDate(datePart);
      }

      // معالجة الوقت
      const timeMatch = dateString.match(/T(\d{2}:\d{2})/);

      if (timeMatch) {
        setActivityTime(timeMatch[1]);
      } else {
        const sqlTimeMatch = dateString.match(/\s(\d{2}:\d{2})/);

        if (sqlTimeMatch) {
          setActivityTime(sqlTimeMatch[1]);
        }
      }

      setDuration(String(activity.duration ?? ''));
      setDistance(
        activity.distance === null ? '' : String(activity.distance)
      );
      setCalories(
        activity.calories === null ? '' : String(activity.calories)
      );
      setComment(activity.comment ?? '');

      // تحميل الصورة القديمة بالرابط الكامل
      const existingPhoto = getPhotoUrl(activity.photo_url);

      setPhoto(existingPhoto);
      setHadOriginalPhoto(!!existingPhoto);

      console.log('Existing photo:', existingPhoto);

    } catch (error: any) {
      Alert.alert(
        'Erreur',
        error.message || 'Impossible de charger cette activité.'
      );
    } finally {
      setLoading(false);
    }
  };

  // التقاط صورة بالكاميرا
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

  // اختيار صورة من الهاتف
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

  // قائمة اختيار الصورة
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

  // التحقق من التاريخ
  const isValidDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }

    const [year, month, day] = value.split('-').map(Number);

    const date = new Date(year, month - 1, day);

    return (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    );
  };

  // هل الصورة المختارة جديدة من الهاتف؟
  const isNewPhoto = (value: string | null) => {
    if (!value) return false;

    return (
      value.startsWith('file://') ||
      value.startsWith('content://')
    );
  };

  // تعديل النشاط
  const handleUpdate = async () => {
    if (
      !duration.trim() ||
      !activityDate.trim() ||
      !activityTime.trim()
    ) {
      Alert.alert(
        'Attention',
        'Veuillez remplir les champs obligatoires.'
      );
      return;
    }

    if (!isValidDate(activityDate)) {
      Alert.alert(
        'Date invalide',
        'Utilisez le format YYYY-MM-DD.'
      );
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(activityTime)) {
      Alert.alert(
        'Heure invalide',
        'Utilisez le format HH:MM.'
      );
      return;
    }

    const [hours, minutes] = activityTime.split(':').map(Number);

    if (hours > 23 || minutes > 59) {
      Alert.alert(
        'Heure invalide',
        'Veuillez saisir une heure correcte.'
      );
      return;
    }

    const durationValue = Number(duration);

    const distanceValue = distance.trim() === ''
      ? null
      : Number(distance.replace(',', '.'));

    const caloriesValue = calories.trim() === ''
      ? null
      : Number(calories);

    if (
      !Number.isInteger(durationValue) ||
      durationValue <= 0
    ) {
      Alert.alert(
        'Durée invalide',
        'La durée doit être un nombre entier positif.'
      );
      return;
    }

    if (
      distanceValue !== null &&
      (!Number.isFinite(distanceValue) || distanceValue < 0)
    ) {
      Alert.alert(
        'Distance invalide',
        'La distance doit être positive ou égale à zéro.'
      );
      return;
    }

    if (
      caloriesValue !== null &&
      (!Number.isInteger(caloriesValue) || caloriesValue < 0)
    ) {
      Alert.alert(
        'Calories invalides',
        'Les calories doivent être un entier positif ou égal à zéro.'
      );
      return;
    }

    try {
      setSaving(true);

      const token = await SecureStore.getItemAsync('userToken');

      if (!token) {
        router.replace('/');
        return;
      }

      const isPhotoNew = isNewPhoto(photo);

      let response;

      if (isPhotoNew && photo) {
        // صورة جديدة: إرسال FormData باستعمال Expo File
        const formData = new FormData();

        formData.append('activity_type_id', String(selectedType));
        formData.append(
          'activity_date',
          `${activityDate}T${activityTime}:00`
        );
        formData.append('duration', String(durationValue));

        if (distanceValue !== null) {
          formData.append('distance', String(distanceValue));
        }

        if (caloriesValue !== null) {
          formData.append('calories', String(caloriesValue));
        }

        formData.append('comment', comment.trim());

        const photoFile = new File(photo);
        formData.append('photo', photoFile);

        response = await expoFetch(`${API_URL}/activities/${id}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });

      } else {
        // الاحتفاظ بالصورة القديمة أو حذفها
        const body: any = {
          activity_type_id: selectedType,
          activity_date: `${activityDate}T${activityTime}:00`,
          duration: durationValue,
          distance: distanceValue,
          calories: caloriesValue,
          comment: comment.trim(),
        };

        // إذا حذف المستخدم الصورة القديمة
        if (!photo && hadOriginalPhoto) {
          body.remove_photo = true;
        }

        response = await fetch(`${API_URL}/activities/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        });
      }

      if (response.status === 401 || response.status === 403) {
        await SecureStore.deleteItemAsync('userToken');
        router.replace('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'La modification a échoué.'
        );
      }

      Alert.alert(
        'Modification réussie',
        'Votre activité a été mise à jour.',
        [
          {
            text: 'OK',
            onPress: () => router.replace('/activities'),
          },
        ]
      );

    } catch (error: any) {
      console.error('Update error:', error);

      Alert.alert(
        'Erreur',
        error.message || 'Impossible de modifier cette activité.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="dark" />

        <ActivityIndicator size="large" color="#2864F0" />

        <Text style={styles.loadingText}>
          Chargement de l'activité...
        </Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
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

          <View style={styles.headerInfo}>
            <Text style={styles.brand}>
              SPORTTRACK
            </Text>

            <Text style={styles.title}>
              Modifier activité
            </Text>
          </View>
        </View>

        <Text style={styles.subtitle}>
          Modifiez les informations de votre performance sportive.
        </Text>

        {/* TYPE */}
        <View style={styles.section}>
          <Text style={styles.label}>
            TYPE D'ACTIVITÉ
          </Text>

          <View style={styles.typesGrid}>
            {activityTypes.map(type => (
              <TouchableOpacity
                key={type.id}
                style={[
                  styles.typeCard,
                  selectedType === type.id && styles.selectedTypeCard,
                ]}
                onPress={() => setSelectedType(type.id)}
                activeOpacity={0.8}
              >
                <Text style={styles.typeIcon}>
                  {type.icon}
                </Text>

                <Text
                  style={[
                    styles.typeName,
                    selectedType === type.id && styles.selectedTypeName,
                  ]}
                >
                  {type.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* DATE */}
        <View style={styles.section}>
          <Text style={styles.label}>DATE</Text>

          <TextInput
            style={styles.input}
            value={activityDate}
            onChangeText={setActivityDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#94A3B8"
            keyboardType="numbers-and-punctuation"
          />
        </View>

        {/* TIME */}
        <View style={styles.section}>
          <Text style={styles.label}>HEURE</Text>

          <TextInput
            style={styles.input}
            value={activityTime}
            onChangeText={setActivityTime}
            placeholder="HH:MM"
            placeholderTextColor="#94A3B8"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </View>

        {/* DURATION */}
        <View style={styles.section}>
          <Text style={styles.label}>
            DURÉE (MINUTES) *
          </Text>

          <TextInput
            style={styles.input}
            value={duration}
            onChangeText={setDuration}
            placeholder="Exemple : 45"
            placeholderTextColor="#94A3B8"
            keyboardType="numeric"
          />
        </View>

        {/* DISTANCE */}
        <View style={styles.section}>
          <Text style={styles.label}>
            DISTANCE (KM)
          </Text>

          <TextInput
            style={styles.input}
            value={distance}
            onChangeText={setDistance}
            placeholder="Exemple : 5.5"
            placeholderTextColor="#94A3B8"
            keyboardType="decimal-pad"
          />
        </View>

        {/* CALORIES */}
        <View style={styles.section}>
          <Text style={styles.label}>
            CALORIES (KCAL)
          </Text>

          <TextInput
            style={styles.input}
            value={calories}
            onChangeText={setCalories}
            placeholder="Exemple : 300"
            placeholderTextColor="#94A3B8"
            keyboardType="numeric"
          />
        </View>

        {/* PHOTO */}
        <View style={styles.section}>
          <Text style={styles.label}>
            PHOTO DE L'ACTIVITÉ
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

          {photo ? (
            <View style={styles.photoPreviewContainer}>
              <Image
                source={{ uri: photo }}
                style={styles.photoPreview}
                resizeMode="cover"
                onError={() => {
                  console.log('Impossible de charger cette photo:', photo);
                }}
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
          ) : (
            <View style={styles.noPhoto}>
              <Text style={styles.noPhotoText}>
                📷 Aucune photo sélectionnée
              </Text>
            </View>
          )}
        </View>

        {/* COMMENT */}
        <View style={styles.section}>
          <Text style={styles.label}>
            COMMENTAIRE
          </Text>

          <TextInput
            style={[styles.input, styles.commentInput]}
            value={comment}
            onChangeText={setComment}
            placeholder="Ajouter un commentaire..."
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* SAVE */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            saving && styles.disabledButton,
          ]}
          onPress={handleUpdate}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              Enregistrer les modifications
            </Text>
          )}
        </TouchableOpacity>

        {/* CANCEL */}
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={saving}
        >
          <Text style={styles.cancelButtonText}>
            Annuler
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },

  loadingContainer: {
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
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  backText: {
    color: '#101D3A',
    fontSize: 31,
    marginTop: -4,
  },

  headerInfo: {
    marginLeft: 13,
  },

  brand: {
    color: '#2864F0',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
  },

  title: {
    color: '#101D3A',
    fontSize: 23,
    fontWeight: '900',
    marginTop: 3,
  },

  subtitle: {
    color: '#8491A7',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 15,
    marginBottom: 25,
  },

  section: {
    marginBottom: 20,
  },

  label: {
    color: '#718096',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
    marginBottom: 10,
  },

  typesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },

  typeCard: {
    width: '31%',
    minHeight: 88,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EDF5',
  },

  selectedTypeCard: {
    backgroundColor: '#EEF3FF',
    borderColor: '#2864F0',
    borderWidth: 2,
  },

  typeIcon: {
    fontSize: 25,
    marginBottom: 7,
  },

  typeName: {
    color: '#718096',
    fontSize: 10,
    fontWeight: '800',
  },

  selectedTypeName: {
    color: '#2864F0',
  },

  input: {
    minHeight: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    paddingHorizontal: 15,
    color: '#101D3A',
    fontSize: 13,
  },

  photoButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#2864F0',
    borderStyle: 'dashed',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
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
    backgroundColor: '#EEF3FF',
  },

  removePhotoButton: {
    padding: 12,
    alignItems: 'center',
  },

  removePhotoText: {
    color: '#E04444',
    fontWeight: '800',
  },

  noPhoto: {
    height: 80,
    marginTop: 15,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  noPhotoText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },

  commentInput: {
    minHeight: 110,
    paddingTop: 14,
  },

  saveButton: {
    height: 55,
    borderRadius: 15,
    backgroundColor: '#2864F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },

  disabledButton: {
    opacity: 0.6,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },

  cancelButton: {
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  cancelButtonText: {
    color: '#8491A7',
    fontSize: 12,
    fontWeight: '800',
  },
});
