# SportTrack – Architecture Technique

## 1. Introduction

SportTrack adopte une architecture client-serveur permettant de séparer l'interface mobile, la logique métier et le stockage des données.

L'infrastructure repose sur Docker Compose afin de faciliter le lancement et la gestion des services.

## 2. Architecture globale

L'application est composée de cinq éléments principaux :

- **Application Mobile :** développée avec React Native et Expo.
- **Backend API :** développé avec Node.js et Express.
- **Base de données :** PostgreSQL pour le stockage des informations.
- **Prometheus :** collecte les métriques du Backend.
- **Grafana :** affiche les métriques dans un tableau de bord.

## 3. Schéma d'architecture

```mermaid
flowchart TD
    A["Utilisateur"] --> B["Application Mobile<br/>React Native / Expo"]
    B -->|"Requêtes HTTP / JSON"| C["Backend API<br/>Node.js / Express"]
    C -->|"Lecture / Écriture"| D[("PostgreSQL")]
    C -->|"Métriques /metrics"| E["Prometheus"]
    E -->|"Données collectées"| F["Grafana"]
    F --> G["Dashboard SportTrack Monitoring"]
```

## 4. Description des composants

### 4.1 Application Mobile

L'application mobile constitue l'interface utilisée par les utilisateurs.

Elle permet de :
- Créer un compte et se connecter.
- Vérifier l'adresse e-mail.
- Gérer le profil.
- Ajouter, modifier et supprimer des activités.
- Ajouter des photos aux activités.
- Consulter les statistiques.

Technologies : React Native, Expo et TypeScript.

### 4.2 Backend API

Le Backend traite les requêtes envoyées par l'application mobile.

Ses responsabilités :
- Gérer l'authentification.
- Vérifier les tokens JWT.
- Gérer les activités sportives.
- Traiter les images envoyées.
- Communiquer avec PostgreSQL.
- Exposer les métriques pour Prometheus.

Technologies : Node.js et Express.js.

### 4.3 Base de données PostgreSQL

PostgreSQL assure le stockage des données de l'application.

Elle contient notamment :
- Les utilisateurs.
- Les activités sportives.
- Les informations associées aux photos.

### 4.4 Prometheus

Prometheus collecte périodiquement les métriques exposées par le Backend via l'endpoint `/metrics`.

Il permet de suivre :
- Le nombre de requêtes HTTP.
- Les codes de réponse.
- Les méthodes HTTP.
- L'utilisation de la mémoire.

### 4.5 Grafana

Grafana permet de visualiser les métriques collectées par Prometheus.

Le tableau de bord SportTrack Monitoring présente :
- Backend Status.
- Total HTTP Requests.
- Requests per Second.
- Memory Usage.

## 5. Communication entre les services

La communication suit le fonctionnement suivant :

1. L'utilisateur interagit avec l'application mobile.
2. L'application envoie une requête HTTP au Backend.
3. Le Backend vérifie la requête et applique la logique métier.
4. Le Backend échange avec PostgreSQL si nécessaire.
5. Le Backend retourne une réponse à l'application mobile.
6. Prometheus collecte les métriques du Backend.
7. Grafana visualise les données collectées.

## 6. Conteneurisation avec Docker

Docker permet d'exécuter les services Backend et PostgreSQL dans des conteneurs indépendants.

Docker Compose orchestre les services et configure leur communication à travers un réseau Docker.

Les données PostgreSQL sont conservées dans un volume Docker afin de préserver les données lorsque le conteneur est arrêté.

## 7. Sécurité

L'architecture intègre plusieurs mécanismes de sécurité :

- Authentification avec JWT.
- Hachage des mots de passe.
- Vérification des adresses e-mail.
- Protection des routes API.
- Variables d'environnement pour les informations sensibles.
- Helmet et Rate Limiting.

## 8. Conclusion

L'architecture de SportTrack repose sur une séparation claire entre l'application mobile, le Backend, la base de données et les outils de monitoring.

L'utilisation de Docker, Prometheus et Grafana facilite l'exécution, la supervision et l'évolution du projet.