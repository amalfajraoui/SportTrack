# SportTrack – Guide d'Installation et d'Exécution

## 1. Introduction

Ce document présente les étapes nécessaires pour installer, configurer et exécuter le projet SportTrack.

## 2. Prérequis

Avant de commencer, il faut installer :

- Node.js et npm.
- Docker Desktop.
- Git.
- Expo Go sur un appareil Android.
- Visual Studio Code (recommandé).

## 3. Récupération du projet

Cloner le dépôt Git :

```bash
git clone URL_DU_DEPOT
```

Accéder au dossier :

```bash
cd SportTrack
```

## 4. Configuration du Backend

Accéder au dossier Backend :

```bash
cd backend
```

Installer les dépendances :

```bash
npm install
```

Créer un fichier `.env` à partir de la configuration nécessaire.

Exemple de variables à configurer :

```env
PORT=5001
DB_HOST=localhost
DB_PORT=5433
DB_NAME=sporttrack_db
DB_USER=sporttrack_user
DB_PASSWORD=VOTRE_MOT_DE_PASSE
JWT_SECRET=VOTRE_SECRET_JWT
JWT_EXPIRES_IN=1d

EMAIL_USER=VOTRE_EMAIL
EMAIL_APP_PASSWORD=VOTRE_MOT_DE_PASSE_APPLICATION
```

**Important :** les valeurs sensibles doivent rester privées et ne doivent jamais être publiées sur GitHub.

## 5. Démarrage avec Docker

Revenir à la racine du projet :

```bash
cd ..
```

Construire et démarrer les services :

```bash
docker compose up -d --build
```

Vérifier leur état :

```bash
docker compose ps
```

Consulter les logs :

```bash
docker compose logs -f
```

## 6. Vérification du Backend

Ouvrir l'adresse suivante :

```text
http://localhost:5001/api/health
```

Une réponse JSON confirme le fonctionnement de l'API.

## 7. Configuration de l'application Mobile

Ouvrir un nouveau terminal :

```bash
cd mobile
```

Installer les dépendances :

```bash
npm install
```

Vérifier la variable `API_URL` dans le projet mobile.

Pour tester sur un téléphone Android connecté au même réseau Wi-Fi que le PC, utiliser l'adresse IP locale du PC :

```text
http://ADRESSE_IP_DU_PC:5001/api
```

Remplacer `ADRESSE_IP_DU_PC` par l'adresse IP réelle du PC.

## 8. Lancement de l'application Mobile

Démarrer Expo :

```bash
npx expo start
```

Scanner le QR code avec Expo Go pour ouvrir l'application sur Android.

## 9. Accès aux outils de Monitoring

| Outil | Adresse |
|---|---|
| Backend API | http://localhost:5001 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3000 |

## 10. Arrêt du projet

Pour arrêter les conteneurs :

```bash
docker compose down
```

Cette commande conserve le volume PostgreSQL.

Pour redémarrer le projet :

```bash
docker compose up -d
```

## 11. Conclusion

Ce guide présente les étapes principales pour installer et exécuter SportTrack.

Docker Compose facilite le démarrage des services Backend et PostgreSQL, tandis qu'Expo permet de lancer l'application mobile sur un appareil Android.