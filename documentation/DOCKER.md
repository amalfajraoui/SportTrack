# SportTrack – Documentation Docker

## 1. Introduction

Docker est utilisé dans le projet SportTrack pour conteneuriser les services Backend et PostgreSQL.

Cette approche permet d'exécuter les services dans des environnements isolés et facilite leur gestion à l'aide de Docker Compose.

## 2. Objectifs de la conteneurisation

L'utilisation de Docker permet de :

- Simplifier le lancement du projet.
- Isoler les différents services.
- Faciliter la configuration de l'environnement.
- Assurer une communication entre les conteneurs.
- Préserver les données de la base de données.
- Faciliter le déploiement et la maintenance.

## 3. Dockerfile du Backend

Le Backend possède un fichier `Dockerfile` qui définit les étapes nécessaires à la création de son image Docker.

```dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY . .

RUN mkdir -p uploads/activities

EXPOSE 5001

CMD ["npm", "start"]
```

### Explication

- `FROM` : utilise une image Node.js basée sur Alpine Linux.
- `WORKDIR` : définit le répertoire de travail.
- `COPY` : copie les fichiers nécessaires dans le conteneur.
- `RUN` : installe les dépendances et prépare le dossier des uploads.
- `EXPOSE` : indique le port utilisé par le Backend.
- `CMD` : démarre l'application Node.js.

## 4. Docker Compose

Le fichier `docker-compose.yml` permet de définir et de lancer les services du projet.

SportTrack utilise principalement deux services conteneurisés :

- `postgres` : base de données PostgreSQL.
- `backend` : API Node.js et Express.

### 4.1 Service PostgreSQL

Le service PostgreSQL utilise l'image officielle `postgres:17-alpine`.

Il configure :
- Le nom de la base de données.
- L'utilisateur PostgreSQL.
- Le mot de passe de développement.
- Le port de connexion.
- Le volume de stockage.
- Un Healthcheck pour vérifier la disponibilité de la base de données.

### 4.2 Service Backend

Le service Backend :

- Construit son image à partir du Dockerfile.
- Expose le port 5001.
- Charge les variables d'environnement.
- Communique avec PostgreSQL via le réseau Docker.
- Attend que PostgreSQL soit disponible avant de démarrer.

### 4.3 Réseau Docker

Un réseau nommé `sporttrack_network` permet aux conteneurs de communiquer entre eux.

Le Backend utilise le nom du service `postgres` comme adresse de connexion à la base de données.

### 4.4 Volume Docker

Un volume nommé `sporttrack_postgres_data` permet de conserver les données PostgreSQL même après l'arrêt ou la suppression du conteneur.

Un dossier partagé permet également de conserver les photos envoyées par les utilisateurs.

## 5. Gestion des conteneurs

### Construire et démarrer les services

```bash
docker compose up -d --build
```

### Afficher les conteneurs

```bash
docker compose ps
```

### Consulter les logs

```bash
docker compose logs -f
```

### Consulter les logs du Backend

```bash
docker compose logs -f backend
```

### Consulter les logs PostgreSQL

```bash
docker compose logs -f postgres
```

### Arrêter les services

```bash
docker compose down
```

### Redémarrer les services

```bash
docker compose restart
```

## 6. Vérification du fonctionnement

Après le démarrage des conteneurs, plusieurs vérifications peuvent être effectuées.

### Vérifier l'état des services

```bash
docker compose ps
```

Le service PostgreSQL doit être indiqué comme `healthy` lorsque son Healthcheck réussit.

### Tester le Backend

Ouvrir l'adresse suivante dans un navigateur :

```text
http://localhost:5001/api/health
```

Une réponse JSON confirme que l'API fonctionne correctement.

### Vérifier les métriques

```text
http://localhost:5001/metrics
```

Cet endpoint expose les métriques utilisées par Prometheus.

## 7. Persistance des données

Docker utilise un volume nommé pour conserver les données PostgreSQL.

La commande suivante arrête et supprime les conteneurs sans supprimer les volumes :

```bash
docker compose down
```

Les données PostgreSQL restent ainsi conservées pour un prochain démarrage.

**Attention :** la commande `docker compose down -v` supprime également les volumes associés et peut entraîner la perte des données.

## 8. Conclusion

Docker et Docker Compose facilitent l'exécution et la gestion de l'infrastructure SportTrack.

La conteneurisation permet d'isoler les services, de simplifier leur démarrage et de garantir une meilleure organisation de l'environnement technique.