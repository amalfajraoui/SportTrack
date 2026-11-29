
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';

import { useFocusEffect, router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';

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
  photo_url: string | null;
};

const filters = [
  'Tous',
  'Course',
  'Marche',
  'Vélo',
  'Natation',
  'Fitness',
];

// توحيد كتابة نوع النشاط وإزالة اختلافات الحروف
const normalizeType = (value: string) => {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
};

// تصحيح اسم النشاط عند العرض
const getDisplayType = (type: string) => {
  const normalized = normalizeType(type);

  if (
    normalized.includes('velo') ||
    normalized.includes('v??lo') ||
    normalized.includes('v lo')
  ) {
    return 'Vélo';
  }

  if (normalized.includes('course')) return 'Course';
  if (normalized.includes('marche')) return 'Marche';
  if (normalized.includes('natation')) return 'Natation';
  if (normalized.includes('fitness')) return 'Fitness';

  return type;
};

export default function ActivitiesScreen() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('Tous');

  // تحويل رابط الصورة إلى URL كامل
  const getPhotoUrl = (photoUrl: string | null) => {
    if (!photoUrl) return null;

    if (
      photoUrl.startsWith('http://') ||
      photoUrl.startsWith('https://')
    ) {
      return photoUrl;
    }

    return `${SERVER_URL}${
      photoUrl.startsWith('/') ? '' : '/'
    }${photoUrl}`;
  };

  // تحميل الأنشطة
  const loadActivities = async () => {
    try {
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
        throw new Error(data.message || 'Erreur de chargement');
      }

      const list = Array.isArray(data)
        ? data
        : data.activities || data.data || [];

      console.log('ACTIVITIES:', list);

      setActivities(list);

    } catch (error) {
      console.log('Erreur activités:', error);

      Alert.alert(
        'Erreur',
        'Impossible de charger les activités.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadActivities();
    }, [])
  );

  // حذف نشاط
  const deleteActivity = (id: number) => {
    Alert.alert(
      'Supprimer cette activité',
      'Voulez-vous vraiment supprimer cette activité ?',
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const token =
                await SecureStore.getItemAsync('userToken');

              if (!token) {
                router.replace('/');
                return;
              }

              const response = await fetch(
                `${API_URL}/activities/${id}`,
                {
                  method: 'DELETE',
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                }
              );

              const data = await response.json();

              if (!response.ok) {
                throw new Error(
                  data.message || 'Suppression impossible'
                );
              }

              setActivities(previous =>
                previous.filter(item => item.id !== id)
              );

              Alert.alert(
                'Succès',
                'Activité supprimée avec succès.'
              );

            } catch (error) {
              console.log('Erreur suppression:', error);

              Alert.alert(
                'Erreur',
                'Impossible de supprimer cette activité.'
              );
            }
          },
        },
      ]
    );
  };

  // Recherche et filtres
  const filteredActivities = activities.filter(activity => {
    const type = activity.activity_type || '';
    const displayType = getDisplayType(type);

    const matchesFilter =
      selectedFilter === 'Tous' ||
      normalizeType(displayType) === normalizeType(selectedFilter);

    const searchText = search.toLowerCase();

    const matchesSearch =
      displayType.toLowerCase().includes(searchText) ||
      type.toLowerCase().includes(searchText) ||
      (activity.comment || '').toLowerCase().includes(searchText) ||
      activity.activity_date.includes(searchText);

    return matchesFilter && matchesSearch;
  });

  // Formatage de la date
  const formatDate = (date: string) => {
    const parsed = new Date(date);

    if (isNaN(parsed.getTime())) {
      return date;
    }

    return parsed.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  };

  // Icône selon le type d'activité
  const getIcon = (type: string) => {
    const normalizedType = normalizeType(getDisplayType(type));

    const icons: Record<string, string> = {
      course: '🏃',
      marche: '🚶',
      velo: '🚴',
      natation: '🏊',
      fitness: '💪',
    };

    return icons[normalizedType] || '🏅';
  };

  // Actualiser
  const onRefresh = () => {
    setRefreshing(true);
    loadActivities();
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar style="dark" />

        <ActivityIndicator
          size="large"
          color="#2864F0"
        />

        <Text style={styles.loadingText}>
          Chargement des activités...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#2864F0"
          />
        }
        contentContainerStyle={styles.scrollContent}
      >

        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.replace('/dashboard')}
            style={styles.backButton}
          >
            <Text style={styles.backText}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerText}>
            <Text style={styles.smallTitle}>
              SPORTTRACK
            </Text>

            <Text style={styles.title}>
              Mes activités
            </Text>
          </View>

          <View style={styles.countBadge}>
            <Text style={styles.countText}>
              {activities.length}
            </Text>
          </View>
        </View>

        <Text style={styles.subtitle}>
          Retrouvez et gérez votre historique sportif.
        </Text>

        {/* SEARCH */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher une activité..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />

          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
            >
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* FILTERS */}
        <Text style={styles.sectionTitle}>
          FILTRER PAR TYPE
        </Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersContainer}
        >
          {filters.map(filter => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterButton,
                selectedFilter === filter &&
                  styles.activeFilter,
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedFilter === filter &&
                    styles.activeFilterText,
                ]}
              >
                {filter}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* RESULTS */}
        <View style={styles.resultsHeader}>
          <Text style={styles.sectionTitle}>
            HISTORIQUE
          </Text>

          <Text style={styles.resultsCount}>
            {filteredActivities.length} résultat(s)
          </Text>
        </View>

        {filteredActivities.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🏅</Text>

            <Text style={styles.emptyTitle}>
              Aucune activité trouvée
            </Text>

            <Text style={styles.emptyDescription}>
              Essayez une autre recherche ou ajoutez
              votre première activité.
            </Text>

            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/add-activity')}
            >
              <Text style={styles.addButtonText}>
                + Ajouter une activité
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredActivities.map(activity => (
            <View
              key={activity.id}
              style={styles.activityCard}
            >

              {/* CARD TOP */}
              <View style={styles.cardTop}>
                <View style={styles.activityIcon}>
                  <Text style={styles.activityEmoji}>
                    {getIcon(activity.activity_type)}
                  </Text>
                </View>

                <View style={styles.activityInfo}>
                  <Text style={styles.activityName}>
                    {getDisplayType(activity.activity_type)}
                  </Text>

                  <Text style={styles.activityDate}>
                    {formatDate(activity.activity_date)}
                  </Text>
                </View>

                <View style={styles.durationBadge}>
                  <Text style={styles.durationText}>
                    {activity.duration} min
                  </Text>
                </View>
              </View>

              {/* ACTIVITY PHOTO */}
              {activity.photo_url ? (
                <Image
                  source={{
                    uri: getPhotoUrl(activity.photo_url) || undefined,
                  }}
                  style={styles.activityPhoto}
                  resizeMode="cover"
                  onError={(error) => {
                    console.log(
                      'Erreur chargement photo:',
                      error.nativeEvent.error
                    );

                    console.log(
                      'Photo URL:',
                      getPhotoUrl(activity.photo_url)
                    );
                  }}
                />
              ) : (
                <View style={styles.noPhoto}>
                  <Text style={styles.noPhotoText}>
                    📷 Aucune photo
                  </Text>
                </View>
              )}

              {/* STATS */}
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {activity.distance ?? 0}
                  </Text>

                  <Text style={styles.statLabel}>
                    KM
                  </Text>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {activity.calories ?? 0}
                  </Text>

                  <Text style={styles.statLabel}>
                    CALORIES
                  </Text>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statItem}>
                  <Text style={styles.statValue}>
                    {activity.duration}
                  </Text>

                  <Text style={styles.statLabel}>
                    MINUTES
                  </Text>
                </View>
              </View>

              {/* COMMENT */}
              {!!activity.comment && (
                <Text style={styles.comment}>
                  {activity.comment}
                </Text>
              )}

              {/* ACTIONS */}
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() =>
                    router.push({
                      pathname: '/edit-activity',
                      params: {
                        id: String(activity.id),
                      },
                    })
                  }
                >
                  <Text style={styles.editText}>
                    Modifier
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteActivity(activity.id)}
                >
                  <Text style={styles.deleteText}>
                    Supprimer
                  </Text>
                </TouchableOpacity>
              </View>

            </View>
          ))
        )}

        {/* ADD BUTTON */}
        {filteredActivities.length > 0 && (
          <TouchableOpacity
            style={styles.mainAddButton}
            onPress={() => router.push('/add-activity')}
          >
            <Text style={styles.mainAddText}>
              + Ajouter une activité
            </Text>
          </TouchableOpacity>
        )}

      </ScrollView>
    </View>
  );
}

// STYLES
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F6FC',
  },

  loadingText: {
    color: '#101D3A',
    marginTop: 15,
    fontWeight: '700',
  },

  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  backText: {
    fontSize: 30,
    color: '#101D3A',
    marginTop: -4,
  },

  headerText: {
    flex: 1,
    marginLeft: 13,
  },

  smallTitle: {
    color: '#2864F0',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
  },

  title: {
    color: '#101D3A',
    fontSize: 25,
    fontWeight: '900',
    marginTop: 2,
  },

  countBadge: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#B9F36B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  countText: {
    color: '#101D3A',
    fontSize: 16,
    fontWeight: '900',
  },

  subtitle: {
    color: '#8491A7',
    fontSize: 12,
    marginTop: 13,
    marginBottom: 23,
  },

  searchContainer: {
    height: 55,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#E8EDF5',
  },

  searchIcon: {
    fontSize: 25,
    color: '#2864F0',
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    color: '#101D3A',
    fontSize: 13,
  },

  clearSearch: {
    color: '#8491A7',
    fontSize: 17,
    padding: 5,
  },

  sectionTitle: {
    color: '#718096',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  filtersContainer: {
    marginTop: 13,
    marginBottom: 25,
  },

  filterButton: {
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    marginRight: 9,
    borderWidth: 1,
    borderColor: '#E8EDF5',
  },

  activeFilter: {
    backgroundColor: '#2864F0',
    borderColor: '#2864F0',
  },

  filterText: {
    color: '#718096',
    fontSize: 11,
    fontWeight: '700',
  },

  activeFilterText: {
    color: '#FFFFFF',
  },

  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  resultsCount: {
    color: '#8491A7',
    fontSize: 11,
  },

  activityCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E9EEF6',
    elevation: 2,
    shadowColor: '#101D3A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  activityIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#EEF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  activityEmoji: {
    fontSize: 24,
  },

  activityInfo: {
    flex: 1,
    marginLeft: 12,
  },

  activityName: {
    color: '#101D3A',
    fontSize: 15,
    fontWeight: '900',
  },

  activityDate: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 5,
  },

  durationBadge: {
    backgroundColor: '#F0F5FF',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },

  durationText: {
    color: '#2864F0',
    fontSize: 10,
    fontWeight: '900',
  },

  activityPhoto: {
    width: '100%',
    height: 190,
    borderRadius: 14,
    marginTop: 16,
    backgroundColor: '#EEF3FF',
  },

  noPhoto: {
    height: 55,
    backgroundColor: '#F7F9FD',
    borderRadius: 12,
    marginTop: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },

  noPhotoText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
  },

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: '#F7F9FD',
    borderRadius: 13,
    paddingVertical: 14,
    marginTop: 17,
  },

  statItem: {
    flex: 1,
    alignItems: 'center',
  },

  statValue: {
    color: '#101D3A',
    fontSize: 16,
    fontWeight: '900',
  },

  statLabel: {
    color: '#94A3B8',
    fontSize: 8,
    fontWeight: '800',
    marginTop: 4,
  },

  statDivider: {
    width: 1,
    height: 27,
    backgroundColor: '#E2E8F0',
  },

  comment: {
    color: '#718096',
    fontSize: 11,
    marginTop: 13,
    lineHeight: 18,
  },

  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },

  editButton: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#EEF3FF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  editText: {
    color: '#2864F0',
    fontSize: 11,
    fontWeight: '900',
  },

  deleteButton: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  deleteText: {
    color: '#E54848',
    fontSize: 11,
    fontWeight: '900',
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    marginTop: 10,
  },

  emptyIcon: {
    fontSize: 42,
    marginBottom: 14,
  },

  emptyTitle: {
    color: '#101D3A',
    fontSize: 17,
    fontWeight: '900',
  },

  emptyDescription: {
    color: '#8491A7',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 9,
  },

  addButton: {
    backgroundColor: '#2864F0',
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 13,
    marginTop: 20,
  },

  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 12,
  },

  mainAddButton: {
    height: 54,
    backgroundColor: '#2864F0',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 7,
  },

  mainAddText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 13,
  },
});
