
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';

import { router, useFocusEffect } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import Svg, { Circle } from 'react-native-svg';

const API_URL = 'http://192.168.0.166:5001/api';

type Activity = {
  id: number;
  activity_type: string;
  activity_date: string;
  duration: number;
  distance: number | null;
  calories: number | null;
  comment?: string | null;
};

const COLORS = [
  '#2864F0',
  '#B9F36B',
  '#FF9F43',
  '#A78BFA',
  '#20C997',
  '#F06595',
];

const normalize = (value: string) =>
  value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const getTypeLabel = (type: string) => {
  const value = normalize(type);

  if (value.includes('course') || value.includes('running')) return 'Course';
  if (value.includes('marche') || value.includes('walking')) return 'Marche';
  if (value.includes('velo') || value.includes('cycling')) return 'Vélo';
  if (value.includes('natation') || value.includes('swimming')) return 'Natation';
  if (value.includes('fitness')) return 'Fitness';

  return type || 'Autre';
};

const getTypeIcon = (type: string) => {
  const label = getTypeLabel(type);

  switch (label) {
    case 'Course': return '🏃';
    case 'Marche': return '🚶';
    case 'Vélo': return '🚴';
    case 'Natation': return '🏊';
    case 'Fitness': return '🏋️';
    default: return '⚡';
  }
};

const getLastSevenDays = () => {
  const days = [];
  const today = new Date();

  for (let i = 6; i >= 0; i--) {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i
    );

    days.push({
      date,
      label: date.toLocaleDateString('fr-FR', {
        weekday: 'short',
      }),
      count: 0,
    });
  }

  return days;
};

export default function StatisticsScreen() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const token = await SecureStore.getItemAsync('userToken');

      if (!token) {
        router.replace('/');
        return;
      }

      const response = await fetch(`${API_URL}/activities`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 401 || response.status === 403) {
        await SecureStore.deleteItemAsync('userToken');
        router.replace('/');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Impossible de charger les statistiques');
      }

      const list = Array.isArray(data)
        ? data
        : data.activities || data.data || [];

      setActivities(list);
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStatistics();
    }, [loadStatistics])
  );

  const totalActivities = activities.length;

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

  const hours = Math.floor(totalDuration / 60);
  const minutes = totalDuration % 60;

  // Répartition par type d'activité
  const typeMap: Record<string, number> = {};

  activities.forEach((item) => {
    const label = getTypeLabel(item.activity_type);
    typeMap[label] = (typeMap[label] || 0) + 1;
  });

  const typeStats = Object.entries(typeMap).map(([label, count]) => ({
    label,
    count,
  }));

  const circumference = 2 * Math.PI * 65;

  // Activités des 7 derniers jours
  const weeklyStats = getLastSevenDays();

  activities.forEach((activity) => {
    const activityDate = new Date(activity.activity_date);

    if (Number.isNaN(activityDate.getTime())) return;

    const matchingDay = weeklyStats.find((day) =>
      day.date.getFullYear() === activityDate.getFullYear() &&
      day.date.getMonth() === activityDate.getMonth() &&
      day.date.getDate() === activityDate.getDate()
    );

    if (matchingDay) {
      matchingDay.count++;
    }
  });

  const maxWeeklyCount = Math.max(
    1,
    ...weeklyStats.map((day) => day.count)
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2864F0" />
        <Text style={styles.loadingText}>
          Chargement des statistiques...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backText}>←</Text>
          </TouchableOpacity>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Statistiques</Text>
            <Text style={styles.headerSubtitle}>
              Analyse de tes performances
            </Text>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={loadStatistics}
          >
            <Text style={styles.refreshText}>↻</Text>
          </TouchableOpacity>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={loadStatistics}
            >
              <Text style={styles.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* INTRO */}
            <View style={styles.introCard}>
              <View style={styles.introTextContainer}>
                <Text style={styles.introSmall}>TON ÉVOLUTION</Text>
                <Text style={styles.introTitle}>
                  Chaque effort{'\n'}compte.
                </Text>
                <Text style={styles.introDescription}>
                  Découvre ton activité sportive.
                </Text>
              </View>

              <Text style={styles.introIcon}>🏆</Text>
            </View>

            {/* STAT CARDS */}
            <Text style={styles.sectionTitle}>Vue globale</Text>

            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statIcon}>⚡</Text>
                <Text style={styles.statValue}>{totalActivities}</Text>
                <Text style={styles.statLabel}>Activités</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>📍</Text>
                <Text style={styles.statValue}>
                  {totalDistance.toFixed(1)}
                </Text>
                <Text style={styles.statLabel}>Distance (km)</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>🔥</Text>
                <Text style={styles.statValue}>
                  {totalCalories.toLocaleString('fr-FR')}
                </Text>
                <Text style={styles.statLabel}>Calories (kcal)</Text>
              </View>

              <View style={styles.statCard}>
                <Text style={styles.statIcon}>⏱️</Text>
                <Text style={styles.statValue}>
                  {hours}h {minutes}m
                </Text>
                <Text style={styles.statLabel}>Durée totale</Text>
              </View>
            </View>

            {/* WEEKLY CHART */}
            <View style={styles.chartCard}>
              <View style={styles.cardHeading}>
                <View>
                  <Text style={styles.sectionTitle}>Cette semaine</Text>
                  <Text style={styles.cardSubtitle}>
                    Activités des 7 derniers jours
                  </Text>
                </View>
                <Text style={styles.chartEmoji}>📊</Text>
              </View>

              <View style={styles.weekChart}>
                {weeklyStats.map((day, index) => {
                  const barHeight =
                    day.count === 0
                      ? 5
                      : Math.max(12, (day.count / maxWeeklyCount) * 125);

                  return (
                    <View key={index} style={styles.weekColumn}>
                      <Text style={styles.barCount}>
                        {day.count > 0 ? day.count : ''}
                      </Text>

                      <View style={styles.barArea}>
                        <View
                          style={[
                            styles.weekBar,
                            {
                              height: barHeight,
                              backgroundColor:
                                day.count > 0 ? '#2864F0' : '#E8EDF6',
                            },
                          ]}
                        />
                      </View>

                      <Text style={styles.dayLabel}>{day.label}</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* DONUT CHART */}
            <View style={styles.chartCard}>
              <Text style={styles.sectionTitle}>
                Répartition des activités
              </Text>
              <Text style={styles.cardSubtitle}>
                Nombre d'activités par discipline
              </Text>

              {totalActivities === 0 ? (
                <View style={styles.emptyChart}>
                  <Text style={styles.emptyIcon}>📈</Text>
                  <Text style={styles.emptyTitle}>
                    Pas encore de statistiques
                  </Text>
                  <Text style={styles.emptyDescription}>
                    Ajoute ta première activité pour voir tes performances.
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.donutContainer}>
                    <Svg width={210} height={210} viewBox="0 0 200 200">
                      <Circle
                        cx="100"
                        cy="100"
                        r="65"
                        stroke="#E8EDF6"
                        strokeWidth="22"
                        fill="none"
                      />

                      {typeStats.map((item, index) => {
                        const segmentLength =
                          (item.count / totalActivities) * circumference;

                        const previousCount = typeStats
                          .slice(0, index)
                          .reduce((sum, type) => sum + type.count, 0);

                        const offset =
                          (previousCount / totalActivities) * circumference;

                        return (
                          <Circle
                            key={item.label}
                            cx="100"
                            cy="100"
                            r="65"
                            stroke={COLORS[index % COLORS.length]}
                            strokeWidth="22"
                            strokeDasharray={[
                              segmentLength,
                              circumference - segmentLength,
                            ]}
                            strokeDashoffset={-offset}
                            strokeLinecap="butt"
                            fill="none"
                            rotation="-90"
                            origin="100, 100"
                          />
                        );
                      })}
                    </Svg>

                    <View style={styles.donutCenter}>
                      <Text style={styles.donutNumber}>
                        {totalActivities}
                      </Text>
                      <Text style={styles.donutLabel}>Activités</Text>
                    </View>
                  </View>

                  <View style={styles.legend}>
                    {typeStats.map((item, index) => {
                      const percentage = Math.round(
                        (item.count / totalActivities) * 100
                      );

                      return (
                        <View key={item.label} style={styles.legendRow}>
                          <View style={styles.legendLeft}>
                            <View
                              style={[
                                styles.legendDot,
                                {
                                  backgroundColor:
                                    COLORS[index % COLORS.length],
                                },
                              ]}
                            />
                            <Text style={styles.legendIcon}>
                              {getTypeIcon(item.label)}
                            </Text>
                            <Text style={styles.legendName}>
                              {item.label}
                            </Text>
                          </View>

                          <Text style={styles.legendValue}>
                            {item.count} ({percentage}%)
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </>
              )}
            </View>

            {/* RECENT ACTIVITIES */}
            <View style={styles.chartCard}>
              <Text style={styles.sectionTitle}>
                Dernières activités
              </Text>

              {activities.length === 0 ? (
                <Text style={styles.noActivity}>
                  Aucune activité enregistrée.
                </Text>
              ) : (
                activities.slice(0, 5).map((activity) => (
                  <View key={activity.id} style={styles.activityRow}>
                    <View style={styles.activityIconBox}>
                      <Text style={styles.activityIcon}>
                        {getTypeIcon(activity.activity_type)}
                      </Text>
                    </View>

                    <View style={styles.activityInfo}>
                      <Text style={styles.activityName}>
                        {getTypeLabel(activity.activity_type)}
                      </Text>
                      <Text style={styles.activityDate}>
                        {new Date(activity.activity_date).toLocaleDateString(
                          'fr-FR'
                        )}
                      </Text>
                    </View>

                    <View style={styles.activityRight}>
                      <Text style={styles.activityDuration}>
                        {activity.duration} min
                      </Text>
                      <Text style={styles.activityDistance}>
                        {Number(activity.distance || 0).toFixed(1)} km
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>

            {/* BUTTON */}
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => router.push('/add-activity')}
            >
              <Text style={styles.addButtonText}>
                + Ajouter une activité
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FC',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#F3F6FC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    color: '#64748B',
    fontSize: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 15,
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
    fontSize: 27,
    color: '#101D3A',
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 13,
  },
  headerTitle: {
    color: '#101D3A',
    fontSize: 23,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: '#8490A5',
    fontSize: 12,
    marginTop: 3,
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E7EEFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  refreshText: {
    fontSize: 27,
    color: '#2864F0',
  },
  introCard: {
    backgroundColor: '#101D3A',
    borderRadius: 24,
    padding: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 25,
    overflow: 'hidden',
  },
  introTextContainer: {
    flex: 1,
  },
  introSmall: {
    color: '#B9F36B',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 2,
    marginBottom: 10,
  },
  introTitle: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    lineHeight: 32,
  },
  introDescription: {
    color: '#C2CCDF',
    fontSize: 12,
    marginTop: 9,
  },
  introIcon: {
    fontSize: 55,
    marginLeft: 8,
  },
  sectionTitle: {
    color: '#101D3A',
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 13,
    marginBottom: 25,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 19,
    padding: 16,
    marginBottom: 12,
    minHeight: 130,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#EDF1F7',
  },
  statIcon: {
    fontSize: 23,
    marginBottom: 9,
  },
  statValue: {
    color: '#101D3A',
    fontSize: 23,
    fontWeight: '900',
  },
  statLabel: {
    color: '#8994A8',
    fontSize: 12,
    marginTop: 4,
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 19,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#EDF1F7',
  },
  cardHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardSubtitle: {
    color: '#8994A8',
    fontSize: 12,
    marginTop: 4,
  },
  chartEmoji: {
    fontSize: 26,
  },
  weekChart: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 185,
    marginTop: 20,
  },
  weekColumn: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
  },
  barCount: {
    color: '#2864F0',
    fontSize: 11,
    fontWeight: '800',
    height: 18,
  },
  barArea: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  weekBar: {
    width: 19,
    borderRadius: 8,
  },
  dayLabel: {
    color: '#8994A8',
    fontSize: 10,
    marginTop: 10,
  },
  donutContainer: {
    height: 225,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  donutCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  donutNumber: {
    color: '#101D3A',
    fontSize: 29,
    fontWeight: '900',
  },
  donutLabel: {
    color: '#8994A8',
    fontSize: 11,
  },
  legend: {
    marginTop: 12,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: '#F0F2F7',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 9,
  },
  legendIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  legendName: {
    color: '#34415A',
    fontSize: 13,
    fontWeight: '700',
  },
  legendValue: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyChart: {
    alignItems: 'center',
    paddingVertical: 35,
  },
  emptyIcon: {
    fontSize: 42,
    marginBottom: 12,
  },
  emptyTitle: {
    color: '#101D3A',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDescription: {
    color: '#8994A8',
    textAlign: 'center',
    fontSize: 12,
    marginTop: 8,
    lineHeight: 19,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F2F7',
  },
  activityIconBox: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#EEF3FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityIcon: {
    fontSize: 21,
  },
  activityInfo: {
    flex: 1,
    marginLeft: 12,
  },
  activityName: {
    color: '#101D3A',
    fontSize: 13,
    fontWeight: '800',
  },
  activityDate: {
    color: '#8994A8',
    fontSize: 11,
    marginTop: 4,
  },
  activityRight: {
    alignItems: 'flex-end',
  },
  activityDuration: {
    color: '#2864F0',
    fontSize: 12,
    fontWeight: '800',
  },
  activityDistance: {
    color: '#8994A8',
    fontSize: 11,
    marginTop: 4,
  },
  noActivity: {
    color: '#8994A8',
    fontSize: 13,
    marginTop: 15,
  },
  addButton: {
    backgroundColor: '#2864F0',
    borderRadius: 16,
    padding: 17,
    alignItems: 'center',
    marginTop: 5,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  errorCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 18,
    alignItems: 'center',
  },
  errorText: {
    color: '#D94848',
    textAlign: 'center',
    fontSize: 13,
  },
  retryButton: {
    marginTop: 15,
    backgroundColor: '#2864F0',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  retryText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
