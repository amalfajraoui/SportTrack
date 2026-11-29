# SportTrack – Documentation Monitoring

## 1. Introduction

Le monitoring permet de surveiller le fonctionnement et les performances de l'application SportTrack.

Le projet utilise deux outils principaux :

- **Prometheus :** collecte et stocke les métriques du Backend.
- **Grafana :** visualise les métriques dans des tableaux de bord.

## 2. Architecture du Monitoring

Le système de monitoring fonctionne selon le processus suivant :

1. Le Backend expose ses métriques via l'endpoint `/metrics`.
2. Prometheus interroge périodiquement cet endpoint.
3. Prometheus collecte et stocke les données.
4. Grafana utilise Prometheus comme source de données.
5. Les métriques sont affichées dans le dashboard SportTrack Monitoring.

## 3. Configuration de Prometheus

Le fichier de configuration est situé dans :

```text
infrastructure/monitoring/prometheus.yml
```

Configuration utilisée :

```yaml
global:
  scrape_interval: 5s

scrape_configs:
  - job_name: "sporttrack-backend"
    metrics_path: /metrics
    static_configs:
      - targets: ["backend:5001"]
```

### Explication

- `scrape_interval: 5s` : Prometheus collecte les métriques toutes les 5 secondes.
- `job_name` : identifie le service surveillé.
- `metrics_path` : indique le chemin de l'endpoint des métriques.
- `targets` : définit l'adresse du Backend dans le réseau Docker.

## 4. Métriques surveillées

Le Backend expose plusieurs métriques permettant de suivre son fonctionnement.

### 4.1 Nombre de requêtes HTTP

Cette métrique permet de connaître le nombre de requêtes reçues par le Backend.

Exemple de requête PromQL :

```promql
sum(sporttrack_http_requests_total)
```

### 4.2 Nombre de requêtes par seconde

Cette métrique permet de suivre l'évolution du trafic HTTP.

```promql
sum(rate(sporttrack_http_requests_total[1m]))
```

### 4.3 Utilisation de la mémoire

Cette métrique permet de surveiller la mémoire utilisée par le processus Node.js.

```promql
process_resident_memory_bytes / 1024 / 1024
```

Le résultat est exprimé en mégaoctets (MB).

### 4.4 État du Backend

La métrique `up` permet de vérifier si Prometheus arrive à collecter les métriques du Backend.

```promql
up{job="sporttrack-backend"}
```

Une valeur de `1` indique que la cible est accessible. Une valeur de `0` indique un problème de collecte.

## 5. Configuration de Grafana

Grafana est utilisé pour afficher les données collectées par Prometheus.

L'application est accessible à l'adresse :

```text
http://localhost:3000
```

La source de données utilisée est Prometheus.

Son adresse dans le réseau Docker est :

```text
http://prometheus:9090
```

## 6. Dashboard SportTrack Monitoring

Un tableau de bord nommé **SportTrack Monitoring** a été créé.

Il contient les indicateurs suivants :

| Panel | Description |
|---|---|
| Backend Status | État de disponibilité du Backend |
| Total HTTP Requests | Nombre total de requêtes HTTP |
| Requests per Second | Nombre de requêtes par seconde |
| Memory Usage | Mémoire utilisée par le processus Node.js |

## 7. Vérification du Monitoring

Pour vérifier le fonctionnement de Prometheus :

1. Accéder à l'interface Prometheus.
2. Ouvrir la page Status puis Targets.
3. Vérifier le job `sporttrack-backend`.
4. Vérifier que son état est `UP`.

Pour Grafana :

1. Accéder à l'interface Grafana.
2. Ouvrir le dashboard SportTrack Monitoring.
3. Vérifier les valeurs des différents panels.
4. Effectuer des actions dans l'application mobile.
5. Observer l'évolution des métriques.

## 8. Conclusion

L'intégration de Prometheus et Grafana permet de surveiller le Backend SportTrack et de visualiser ses principales métriques.

Cette solution facilite la détection des problèmes et offre une meilleure visibilité sur le fonctionnement de l'application.