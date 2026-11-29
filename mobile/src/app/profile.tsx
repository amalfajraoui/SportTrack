
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ImageBackground,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';

const API_URL = 'http://192.168.0.166:5001/api';

export default function ProfileScreen() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const token = await SecureStore.getItemAsync('userToken');

      if (!token) {
        router.replace('/');
        return;
      }

      const response = await fetch(`${API_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Impossible de charger le profil.'
        );
      }

      setUser(data.user || data);
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment quitter votre compte ?',
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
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

        <TouchableOpacity
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.backLink}>
            Retour au Dashboard
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const initial =
    user.full_name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HERO IMAGE */}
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
            <Text style={styles.coverTag}>
              YOUR FITNESS JOURNEY
            </Text>

            <Text style={styles.coverTitle}>
              Stronger{'\n'}Every Day.
            </Text>

            <View style={styles.limeLine} />
          </View>
        </ImageBackground>

        {/* PROFILE CARD */}
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View style={styles.avatarBorder}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {initial}
                </Text>
              </View>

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

          <Text style={styles.memberSubtitle}>
            SPORTTRACK ATHLETE
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>
            Informations personnelles
          </Text>

          {/* NAME */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconBlue}>
              <Text style={styles.infoIconText}>♙</Text>
            </View>

            <View style={styles.infoDetails}>
              <Text style={styles.infoLabel}>
                NOM COMPLET
              </Text>

              <Text style={styles.infoValue}>
                {user.full_name || 'Non disponible'}
              </Text>
            </View>
          </View>

          {/* EMAIL */}
          <View style={styles.infoRow}>
            <View style={styles.infoIconGreen}>
              <Text style={styles.infoIconText}>✉</Text>
            </View>

            <View style={styles.infoDetails}>
              <Text style={styles.infoLabel}>
                ADRESSE EMAIL
              </Text>

              <Text style={styles.infoValue}>
                {user.email || 'Non disponible'}
              </Text>
            </View>

            <View style={styles.checkBadge}>
              <Text style={styles.checkText}>✓</Text>
            </View>
          </View>
        </View>

        {/* SETTINGS */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>
            Espace personnel
          </Text>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.replace('/dashboard')}
          >
            <View style={styles.actionIcon}>
              <Text style={styles.actionIconText}>⌂</Text>
            </View>

            <View style={styles.actionDetails}>
              <Text style={styles.actionTitle}>
                Mon Dashboard
              </Text>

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
            <Text style={styles.logoutText}>
              Déconnexion
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          SPORTTRACK © 2026
        </Text>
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

  // COVER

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

  // PROFILE CARD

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
    shadowOffset: {
      width: 0,
      height: 5,
    },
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

  // ACTIONS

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
    fontSize: 27,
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

  footer: {
    textAlign: 'center',
    color: '#A2AEC0',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 2,
    marginTop: 30,
  },
});
