
import React, { useState, useCallback } from 'react';

import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ImageBackground,
  RefreshControl,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://192.168.0.166:5001/api';

type Activity = {
  id: number;
  activity_type: string;
  activity_date: string;
  duration: number;
  distance: number;
  calories: number;
  comment: string;
};

export default function DashboardScreen() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadActivities = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');

      if (!token) {
        router.replace('/');
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      // Récupérer les activités
      const activitiesResponse = await fetch(
        `${API_URL}/activities`,
        { headers }
      );

      const activitiesData = await activitiesResponse.json();

      if (!activitiesResponse.ok) {
        if (
          activitiesResponse.status === 401 ||
          activitiesResponse.status === 403
        ) {
          await SecureStore.deleteItemAsync('userToken');
          router.replace('/');
          return;
        }

        throw new Error(
          activitiesData.message || 'Erreur de chargement des activités'
        );
      }

      setActivities(
        Array.isArray(activitiesData)
          ? activitiesData
          : activitiesData.activities || activitiesData.data || []
      );

      // Récupérer le profil utilisateur
      const userResponse = await fetch(
        `${API_URL}/users/me`,
        { headers }
      );

      const userData = await userResponse.json();

      if (!userResponse.ok) {
        if (
          userResponse.status === 401 ||
          userResponse.status === 403
        ) {
          await SecureStore.deleteItemAsync('userToken');
          router.replace('/');
          return;
        }

        throw new Error(
          userData.message || 'Erreur de chargement du profil'
        );
      }

      setUser(userData.user || userData);

    } catch (error: any) {
      Alert.alert(
        'Erreur',
        error.message || 'Une erreur est survenue'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Charger les données à chaque retour au Dashboard
  useFocusEffect(
    useCallback(() => {
      loadActivities();
    }, [])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadActivities();
  }, []);

  // Statistiques
  const totalDistance = activities.reduce(
    (sum, item) => sum + Number(item.distance || 0),
    0
  );

  const totalCalories = activities.reduce(
    (sum, item) => sum + Number(item.calories || 0),
    0
  );

  const totalDuration = activities.reduce(
    (sum, item) => sum + Number(item.duration || 0),
    0
  );

  // Formater la date
  const formatDate = (date: string) => {
    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) {
      return date;
    }

    return parsedDate.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // Icône selon le type d'activité
  const getActivityIcon = (type: string) => {
    const value = type?.toLowerCase() || '';

    if (value.includes('course') || value.includes('running')) {
      return '🏃';
    }

    if (
      value.includes('vélo') ||
      value.includes('velo') ||
      value.includes('cycling')
    ) {
      return '🚴';
    }

    if (value.includes('natation') || value.includes('swim')) {
      return '🏊';
    }

    if (value.includes('marche') || value.includes('walking')) {
      return '🚶';
    }

    if (value.includes('fitness') || value.includes('musculation')) {
      return '💪';
    }

    return '⚡';
  };

  // Écran de chargement
  if (loading) {
    return (
      <View style={styles.loadingScreen}>
        <StatusBar style="light" />

        <View style={styles.loadingLogo}>
          <Text style={styles.loadingLogoText}>S</Text>
        </View>

        <ActivityIndicator
          size="large"
          color="#B9F36B"
        />

        <Text style={styles.loadingText}>
          Préparation de votre Dashboard...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#2864F0"
            colors={['#2864F0']}
          />
        }
        contentContainerStyle={styles.scrollContent}
      >

        {/* HEADER */}
        <View style={styles.header}>
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoText}>S</Text>
            </View>

            <View>
              <Text style={styles.brandName}>
                SPORTTRACK
              </Text>

              <Text style={styles.brandSubtitle}>
                YOUR FITNESS COMPANION
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.push('/profile')}
          >
            <Text style={styles.profileIcon}>♙</Text>
          </TouchableOpacity>
        </View>

        {/* HERO */}
        <ImageBackground
          source={{
            uri: 'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?w=1200&q=85',
          }}
          style={styles.hero}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroOverlay} />

          <View style={styles.heroContent}>
            <Text style={styles.heroTag}>
              KEEP MOVING FORWARD
            </Text>

            <Text style={styles.heroTitle}>
              Stronger{'\n'}
              <Text style={styles.heroHighlight}>
                Every Day.
              </Text>
            </Text>

            <Text style={styles.heroDescription}>
              Chaque effort compte. Continuez à progresser !
            </Text>

            <View style={styles.heroLine} />
          </View>

          <View style={styles.heroDecoration}>
            <Text style={styles.heroDecorationText}>
              ST
            </Text>
          </View>
        </ImageBackground>

        {/* WELCOME */}
        <View style={styles.welcomeSection}>
          <View style={{ flex: 1 }}>
            <Text style={styles.welcomeTitle}>
              Bonjour, {user?.full_name?.trim()?.split(' ')[0] || 'Athlète'} 👋
            </Text>

            <Text style={styles.welcomeSubtitle}>
              Voici votre progression sportive.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={onRefresh}
            disabled={refreshing}
          >
            <Text style={styles.refreshIcon}>↻</Text>
          </TouchableOpacity>
        </View>

        {/* ADD ACTIVITY BUTTON */}
        <TouchableOpacity
          style={styles.addActivityButton}
          onPress={() => router.push('/add-activity')}
          activeOpacity={0.85}
        >
          <View style={styles.addActivityIconContainer}>
            <Text style={styles.addActivityIcon}>＋</Text>
          </View>

          <View style={styles.addActivityInfo}>
            <Text style={styles.addActivityTitle}>
              Ajouter une activité
            </Text>

            <Text style={styles.addActivitySubtitle}>
              Enregistrer votre nouvelle performance
            </Text>
          </View>

          <Text style={styles.addActivityArrow}>→</Text>
        </TouchableOpacity>

        {/* MES ACTIVITIES BUTTON */}
        <TouchableOpacity
          style={styles.activitiesButton}
          onPress={() => router.push('/activities')}
          activeOpacity={0.85}
        >
          <Text style={styles.activitiesButtonText}>
            Voir toutes mes activités
          </Text>

          <Text style={styles.activitiesButtonArrow}>
            →
          </Text>
        </TouchableOpacity>

        {/* STATISTICS PAGE BUTTON */}
        <TouchableOpacity
          style={styles.activitiesButton}
          onPress={() => router.push('/statistics')}
          activeOpacity={0.85}
        >
          <Text style={styles.activitiesButtonText}>
            Voir mes statistiques détaillées
          </Text>

          <Text style={styles.activitiesButtonArrow}>
            →
          </Text>
        </TouchableOpacity>

        {/* STATISTICS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Vos statistiques
          </Text>

          <Text style={styles.sectionSubtitle}>
            TOTAL
          </Text>
        </View>

        <View style={styles.statsGrid}>

          {/* ACTIVITIES */}
          <View style={styles.statCard}>
            <View style={styles.statTop}>
              <View style={styles.statIconBlue}>
                <Text style={styles.statEmoji}>⚡</Text>
              </View>

              <Text style={styles.statArrow}>↗</Text>
            </View>

            <Text style={styles.statNumber}>
              {activities.length}
            </Text>

            <Text style={styles.statLabel}>
              Activités
            </Text>

            <View style={styles.statBottomLine} />
          </View>

          {/* DISTANCE */}
          <View style={styles.statCard}>
            <View style={styles.statTop}>
              <View style={styles.statIconGreen}>
                <Text style={styles.statEmoji}>📍</Text>
              </View>

              <Text style={styles.statArrow}>↗</Text>
            </View>

            <Text style={styles.statNumber}>
              {totalDistance.toFixed(1)}
            </Text>

            <Text style={styles.statLabel}>
              Distance (km)
            </Text>

            <View style={styles.statBottomLineGreen} />
          </View>

          {/* CALORIES */}
          <View style={styles.statCard}>
            <View style={styles.statTop}>
              <View style={styles.statIconOrange}>
                <Text style={styles.statEmoji}>🔥</Text>
              </View>

              <Text style={styles.statArrow}>↗</Text>
            </View>

            <Text style={styles.statNumber}>
              {totalCalories}
            </Text>

            <Text style={styles.statLabel}>
              Calories (kcal)
            </Text>

            <View style={styles.statBottomLineOrange} />
          </View>

          {/* DURATION */}
          <View style={styles.statCard}>
            <View style={styles.statTop}>
              <View style={styles.statIconPurple}>
                <Text style={styles.statEmoji}>⏱</Text>
              </View>

              <Text style={styles.statArrow}>↗</Text>
            </View>

            <Text style={styles.statNumber}>
              {totalDuration}
            </Text>

            <Text style={styles.statLabel}>
              Durée (min)
            </Text>

            <View style={styles.statBottomLinePurple} />
          </View>

        </View>

        {/* RECENT ACTIVITIES */}
        <View style={styles.activitySectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              Activités récentes
            </Text>

            <Text style={styles.sectionSubtitleNormal}>
              Votre historique sportif
            </Text>
          </View>

          <View style={styles.activityCount}>
            <Text style={styles.activityCountText}>
              {activities.length}
            </Text>
          </View>
        </View>

        {activities.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconContainer}>
              <Text style={styles.emptyIcon}>🏃</Text>
            </View>

            <Text style={styles.emptyTitle}>
              Votre aventure commence ici !
            </Text>

            <Text style={styles.emptyText}>
              Aucune activité enregistrée pour le moment.
              Vos prochaines performances apparaîtront ici.
            </Text>

            <TouchableOpacity
              style={styles.emptyAddButton}
              onPress={() => router.push('/add-activity')}
            >
              <Text style={styles.emptyAddButtonText}>
                Ajouter ma première activité
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          activities.slice(0, 5).map((item) => (
            <View
              style={styles.activityCard}
              key={item.id}
            >
              <View style={styles.activityIconContainer}>
                <Text style={styles.activityEmoji}>
                  {getActivityIcon(item.activity_type)}
                </Text>
              </View>

              <View style={styles.activityInfo}>
                <Text style={styles.activityTitle}>
                  {item.activity_type || 'Activité sportive'}
                </Text>

                <Text style={styles.activityDate}>
                  {formatDate(item.activity_date)}
                </Text>

                <View style={styles.activityMetrics}>
                  <Text style={styles.metricText}>
                    ⏱ {item.duration} min
                  </Text>

                  <Text style={styles.metricText}>
                    📍 {item.distance ?? 0} km
                  </Text>
                </View>
              </View>

              <View style={styles.caloriesBadge}>
                <Text style={styles.caloriesNumber}>
                  {item.calories ?? 0}
                </Text>

                <Text style={styles.caloriesLabel}>
                  KCAL
                </Text>
              </View>
            </View>
          ))
        )}

        {/* FOOTER */}
        <View style={styles.footer}>
          <View style={styles.footerLine} />

          <Text style={styles.footerText}>
            SPORTTRACK © 2026
          </Text>

          <Text style={styles.footerSubtitle}>
            MOVE • TRAIN • IMPROVE
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },

  scrollContent: {
    paddingBottom: 35,
  },

  // LOADING
  loadingScreen: {
    flex: 1,
    backgroundColor: '#101D3A',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 18,
  },

  loadingLogo: {
    width: 65,
    height: 65,
    borderRadius: 20,
    backgroundColor: '#B9F36B',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingLogoText: {
    color: '#101D3A',
    fontSize: 40,
    fontWeight: '900',
  },

  loadingText: {
    color: '#FFFFFF',
    fontSize: 13,
  },

  // HEADER
  header: {
    backgroundColor: '#101D3A',
    paddingTop: 58,
    paddingBottom: 20,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },

  logoBadge: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#B9F36B',
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoText: {
    color: '#101D3A',
    fontSize: 28,
    fontWeight: '900',
  },

  brandName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 2,
  },

  brandSubtitle: {
    color: '#AAB8D0',
    fontSize: 8,
    letterSpacing: 1.5,
    marginTop: 4,
  },

  profileButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.13)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  profileIcon: {
    color: '#B9F36B',
    fontSize: 24,
  },

  // HERO
  hero: {
    height: 235,
    backgroundColor: '#101D3A',
    marginHorizontal: 16,
    marginTop: 17,
    borderRadius: 23,
    overflow: 'hidden',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },

  heroImage: {
    borderRadius: 23,
  },

  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,23,48,0.68)',
  },

  heroContent: {
    zIndex: 2,
  },

  heroTag: {
    color: '#B9F36B',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
  },

  heroTitle: {
    color: '#FFFFFF',
    fontSize: 34,
    lineHeight: 39,
    fontWeight: '900',
    marginTop: 10,
  },

  heroHighlight: {
    color: '#B9F36B',
  },

  heroDescription: {
    color: '#E2E8F0',
    fontSize: 11,
    marginTop: 9,
  },

  heroLine: {
    width: 40,
    height: 4,
    backgroundColor: '#B9F36B',
    borderRadius: 4,
    marginTop: 15,
  },

  heroDecoration: {
    position: 'absolute',
    right: 15,
    bottom: 10,
  },

  heroDecorationText: {
    color: 'rgba(255,255,255,0.12)',
    fontSize: 75,
    fontWeight: '900',
  },

  // WELCOME
  welcomeSection: {
    paddingHorizontal: 21,
    marginTop: 27,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  welcomeTitle: {
    color: '#101D3A',
    fontSize: 20,
    fontWeight: '900',
  },

  welcomeSubtitle: {
    color: '#8491A7',
    fontSize: 11,
    marginTop: 6,
  },

  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#EAF0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  refreshIcon: {
    color: '#2864F0',
    fontSize: 26,
    fontWeight: 'bold',
  },

  // ADD ACTIVITY
  addActivityButton: {
    marginHorizontal: 17,
    marginBottom: 25,
    backgroundColor: '#101D3A',
    borderRadius: 18,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    elevation: 3,
    shadowColor: '#101D3A',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  addActivityIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#B9F36B',
    justifyContent: 'center',
    alignItems: 'center',
  },

  addActivityIcon: {
    color: '#101D3A',
    fontSize: 29,
    fontWeight: '700',
  },

  addActivityInfo: {
    flex: 1,
  },

  addActivityTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },

  addActivitySubtitle: {
    color: '#AAB8D0',
    fontSize: 10,
    marginTop: 5,
  },

  addActivityArrow: {
    color: '#B9F36B',
    fontSize: 24,
    fontWeight: '900',
  },

  // MES ACTIVITIES
  activitiesButton: {
    marginHorizontal: 17,
    marginTop: -12,
    marginBottom: 25,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E5EAF2',
  },

  activitiesButtonText: {
    color: '#2864F0',
    fontSize: 13,
    fontWeight: '900',
  },

  activitiesButtonArrow: {
    color: '#2864F0',
    fontSize: 21,
    fontWeight: '900',
  },

  // SECTION HEADERS
  sectionHeader: {
    marginHorizontal: 21,
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  sectionTitle: {
    color: '#101D3A',
    fontSize: 17,
    fontWeight: '900',
  },

  sectionSubtitle: {
    color: '#2864F0',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1.5,
  },

  sectionSubtitleNormal: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 5,
  },

  // STATISTICS
  statsGrid: {
    marginHorizontal: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },

  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 15,
    minHeight: 143,
    elevation: 2,
    shadowColor: '#101D3A',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  statIconBlue: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EAF0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  statIconGreen: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#EFF8E3',
    justifyContent: 'center',
    alignItems: 'center',
  },

  statIconOrange: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFF1E6',
    justifyContent: 'center',
    alignItems: 'center',
  },

  statIconPurple: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F2EDFF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  statEmoji: {
    fontSize: 17,
  },

  statArrow: {
    color: '#B7C2D3',
    fontSize: 17,
  },

  statNumber: {
    color: '#101D3A',
    fontSize: 27,
    fontWeight: '900',
    marginTop: 12,
  },

  statLabel: {
    color: '#8491A7',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },

  statBottomLine: {
    width: 29,
    height: 3,
    backgroundColor: '#2864F0',
    borderRadius: 3,
    marginTop: 12,
  },

  statBottomLineGreen: {
    width: 29,
    height: 3,
    backgroundColor: '#9BD84C',
    borderRadius: 3,
    marginTop: 12,
  },

  statBottomLineOrange: {
    width: 29,
    height: 3,
    backgroundColor: '#FF9A50',
    borderRadius: 3,
    marginTop: 12,
  },

  statBottomLinePurple: {
    width: 29,
    height: 3,
    backgroundColor: '#9670E8',
    borderRadius: 3,
    marginTop: 12,
  },

  // ACTIVITIES
  activitySectionHeader: {
    marginHorizontal: 21,
    marginTop: 30,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  activityCount: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: '#EAF0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  activityCountText: {
    color: '#2864F0',
    fontWeight: '900',
    fontSize: 12,
  },

  activityCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#101D3A',
    shadowOpacity: 0.04,
    shadowRadius: 7,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  activityIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#EAF0FF',
    justifyContent: 'center',
    alignItems: 'center',
  },

  activityEmoji: {
    fontSize: 23,
  },

  activityInfo: {
    flex: 1,
    marginLeft: 12,
  },

  activityTitle: {
    color: '#101D3A',
    fontSize: 13,
    fontWeight: '900',
  },

  activityDate: {
    color: '#94A3B8',
    fontSize: 10,
    marginTop: 4,
  },

  activityMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },

  metricText: {
    color: '#66758D',
    fontSize: 9,
    fontWeight: '600',
  },

  caloriesBadge: {
    backgroundColor: '#FFF1E6',
    borderRadius: 11,
    paddingHorizontal: 9,
    paddingVertical: 8,
    alignItems: 'center',
  },

  caloriesNumber: {
    color: '#E78336',
    fontSize: 14,
    fontWeight: '900',
  },

  caloriesLabel: {
    color: '#C28B65',
    fontSize: 7,
    fontWeight: '900',
    marginTop: 3,
  },

  // EMPTY STATE
  emptyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    elevation: 2,
  },

  emptyIconContainer: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: '#EFF8E3',
    justifyContent: 'center',
    alignItems: 'center',
  },

  emptyIcon: {
    fontSize: 31,
  },

  emptyTitle: {
    color: '#101D3A',
    fontSize: 15,
    fontWeight: '900',
    marginTop: 17,
    textAlign: 'center',
  },

  emptyText: {
    color: '#8491A7',
    fontSize: 11,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 9,
  },

  emptyAddButton: {
    backgroundColor: '#2864F0',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 17,
  },

  emptyAddButtonText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },

  // FOOTER
  footer: {
    alignItems: 'center',
    marginTop: 35,
  },

  footerLine: {
    width: 35,
    height: 4,
    borderRadius: 4,
    backgroundColor: '#B9F36B',
    marginBottom: 12,
  },

  footerText: {
    color: '#8491A7',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2,
  },

  footerSubtitle: {
    color: '#B0BAC9',
    fontSize: 8,
    letterSpacing: 2,
    marginTop: 6,
  },
});
