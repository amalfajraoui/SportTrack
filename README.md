# SportTrack – Application Mobile de Suivi des Activités Sportives

## 1. Présentation du projet

**SportTrack** est une application mobile permettant aux utilisateurs de suivre, gérer et consulter leurs activités sportives.

L'application offre une interface intuitive pour enregistrer les activités, ajouter des photos, consulter les statistiques et suivre l'évolution des performances.

Le projet adopte une architecture client-serveur et utilise Docker pour la conteneurisation des services, ainsi que Prometheus et Grafana pour la supervision.

## 2. Objectifs du projet

- Développer une application mobile moderne avec React Native.
- Créer une API REST avec Node.js et Express.
- Gérer les données avec PostgreSQL.
- Sécuriser l'authentification avec JWT.
- Mettre en place la vérification des adresses e-mail.
- Permettre l'ajout et la gestion des activités sportives avec photos.
- Conteneuriser les services avec Docker.
- Superviser les performances avec Prometheus et Grafana.

## 3. Technologies utilisées

| Technologie | Rôle |
|---|---|
| React Native | Application mobile |
| Expo | Environnement de développement mobile |
| Node.js | Environnement Backend |
| Express.js | Création de l'API REST |
| PostgreSQL | Base de données relationnelle |
| Docker | Conteneurisation |
| Docker Compose | Orchestration des conteneurs |
| Prometheus | Collecte des métriques |
| Grafana | Visualisation et supervision |
| JWT | Authentification sécurisée |
| Git / GitHub | Gestion du code source |

## 4. Architecture du projet

Le projet repose sur une architecture composée de plusieurs services :

- **Mobile** : interface utilisateur développée avec React Native.
- **Backend** : API REST développée avec Node.js et Express.
- **Database** : base de données PostgreSQL.
- **Prometheus** : collecte des métriques du Backend.
- **Grafana** : visualisation des métriques dans un tableau de bord.

## 5. Fonctionnalités principales

### Authentification
- Inscription.
- Vérification de l'adresse e-mail par code OTP.
- Connexion sécurisée.
- Gestion du profil.
- Déconnexion.

### Gestion des activités
- Ajouter une activité sportive.
- Consulter la liste des activités.
- Modifier une activité.
- Supprimer une activité.
- Ajouter une photo.
- Rechercher et filtrer les activités.

### Statistiques
- Nombre total d'activités.
- Suivi des activités hebdomadaires.
- Visualisation graphique des données.
- Consultation des activités récentes.

## 6. Structure du projet

```text
SportTrack/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── routes/
│   │   └── app.js
│   ├── uploads/
│   ├── Dockerfile
│   └── package.json
│
├── mobile/
│   └── src/
│       └── app/
│
├── infrastructure/
│   └── monitoring/
│       └── prometheus.yml
│
├── documentation/
│
├── docker-compose.yml
└── README.md
```

## 7. Installation et lancement

### Prérequis

- Node.js
- npm
- Docker Desktop
- Expo Go sur Android

### Cloner le projet

```bash
git clone <URL_DU_DEPOT>
cd SportTrack
```

### Démarrer les services Docker

```bash
docker compose up -d --build
```

### Vérifier les conteneurs

```bash
docker compose ps
```

### Consulter les logs

```bash
docker compose logs -f
```

### Arrêter les services

```bash
docker compose down
```

## 8. Accès aux services

| Service | Adresse |
|---|---|
| Backend API | http://localhost:5001 |
| API Health Check | http://localhost:5001/api/health |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3000 |
| Backend Metrics | http://localhost:5001/metrics |

## 9. Monitoring et supervision

Le projet intègre une solution de monitoring basée sur Prometheus et Grafana.

### Prometheus

Prometheus collecte les métriques exposées par le Backend à travers :

```text
/metrics
```

Les métriques permettent notamment de suivre :
- Le nombre de requêtes HTTP.
- Les méthodes HTTP utilisées.
- Les codes de réponse.
- La mémoire utilisée par le processus Node.js.

### Grafana

Grafana permet de visualiser les métriques collectées dans un Dashboard nommé :

**SportTrack Monitoring**

Les indicateurs suivis comprennent :
- Backend Status.
- Total HTTP Requests.
- Requests per Second.
- Memory Usage.

## 10. Sécurité

Plusieurs mécanismes sont intégrés :
- Authentification JWT.
- Hachage des mots de passe.
- Vérification des e-mails.
- Helmet pour les en-têtes HTTP.
- CORS.
- Rate Limiting pour limiter les requêtes.
- Variables d'environnement pour la configuration.

## 11. Conclusion

SportTrack est un projet mobile basé sur une architecture moderne et conteneurisée.

L'intégration de Docker, Prometheus et Grafana permet de faciliter le déploiement, la gestion et la supervision des différents services de l'application.

Le projet constitue une base évolutive pouvant accueillir de nouvelles fonctionnalités et améliorations.