# StageConnect — Plateforme de stages et d’offres

> Conception, développement, industrialisation et supervision d’une application web avec une chaîne DevOps de bout en bout.

![Version](https://img.shields.io/badge/version-1.0.0-blue) ![Next.js](https://img.shields.io/badge/Next.js-15-black) ![MySQL](https://img.shields.io/badge/MySQL-8.4-blue) ![Kubernetes](https://img.shields.io/badge/Kubernetes-Helm-326CE5)

**Université Abdelmalek Essaâdi — Faculté Polydisciplinaire de Larache**  
Master DevOps & Cloud Computing · Module DevOps II · Mini-projet, groupe 8 · 2026–2027

**Équipe :** Nouha Rami et Fatima Azahrae Asrih.

[Code source](https://github.com/noharami-devops/stage-platform) · [Version v1.0.0](https://github.com/noharami-devops/stage-platform/tree/v1.0.0) · [Docker Hub](https://hub.docker.com/r/noharami/stage-platform/tags)

## Sommaire

- [1. Résumé](#1-résumé)
- [2. Contexte et objectifs](#2-contexte-et-objectifs)
- [3. Cahier des charges](#3-cahier-des-charges)
- [4. Architecture globale](#4-architecture-globale)
- [5. Technologies et organisation du dépôt](#5-technologies-et-organisation-du-dépôt)
- [6. Conception fonctionnelle et données](#6-conception-fonctionnelle-et-données)
- [7. API et sécurité](#7-api-et-sécurité)
- [8. Collaboration et versionnement](#8-collaboration-et-versionnement)
- [9. Installation locale](#9-installation-locale)
- [10. Conteneurisation Docker](#10-conteneurisation-docker)
- [11. Pipeline Jenkins CI/CD](#11-pipeline-jenkins-cicd)
- [12. Tests et qualité](#12-tests-et-qualité)
- [13. Kubernetes et Helm](#13-kubernetes-et-helm)
- [14. Quotas et persistance](#14-quotas-et-persistance)
- [15. Supervision Nagios](#15-supervision-nagios)
- [16. Incidents et résolution](#16-incidents-et-résolution)
- [17. Résultats et livraison](#17-résultats-et-livraison)
- [18. Scénario de démonstration](#18-scénario-de-démonstration)
- [19. Limites et perspectives](#19-limites-et-perspectives)
- [20. Conclusion et références](#20-conclusion-et-références)

## 1. Résumé

StageConnect centralise la publication des offres de stage, les candidatures étudiantes et la validation administrative des conventions. Le projet associe une application Next.js full-stack à MySQL et à une chaîne d’intégration et de livraison continues. Le même artefact Docker testé est promu de DEV vers PROD après validation humaine. Kubernetes assure l’orchestration, Helm paramètre les environnements et Nagios contrôle leur disponibilité.

| Indicateur | Résultat observé le 21 décembre 2026 |
|---|---|
| Jenkins | Build #6 : SUCCESS, 15 stages |
| Tests unitaires | 7/7 |
| Scénarios d’intégration | 30/30 |
| Smoke tests | 5/5 DEV et 5/5 PROD |
| Audit npm | 0 vulnérabilité signalée |
| Kubernetes | 5 pods Running, aucun redémarrage au contrôle final |
| Nagios | 2 hôtes logiques UP, 8 services OK |
| Livraison | Tag Git `v1.0.0` publié |

Ces résultats constituent un instantané de validation, et non des indicateurs temps réel ni une garantie d’absence de vulnérabilités.

## 2. Contexte et objectifs

La gestion des stages implique plusieurs acteurs et des échanges successifs. Une plateforme centralisée permet de suivre le cycle de vie d’une candidature, de réduire la dispersion des informations et de séparer les responsabilités. Le projet répond également à une problématique d’industrialisation : comment livrer une application de manière reproductible, vérifier son fonctionnement avant promotion et détecter une indisponibilité après déploiement ?

Les objectifs sont de proposer un parcours métier cohérent, automatiser la construction et les tests, isoler les environnements, conserver les données malgré le remplacement des pods et superviser les services. Le projet est réalisé dans un environnement pédagogique local, et non sur une infrastructure de production publique.

## 3. Cahier des charges

| Exigence du sujet Groupe 8 | Réalisation | Preuve / section |
|---|---|---|
| Publication et consultation des offres | Interfaces et API offres | §6–7 |
| Candidature et suivi | API candidatures et statuts | §6–7 |
| Trois profils | STUDENT, COMPANY, ADMIN | §6–7 |
| Gestion des conventions | Demande et décision administrative | §6–7 |
| Git | Branches, PR, tag stable | §8, §17 |
| Jenkins | Construction, tests, publication, déploiement | §11 |
| Docker | Image applicative multi-stage et MySQL | §10 |
| Kubernetes / Helm | Deux releases du même chart | §13 |
| Différences DEV / PROD | Réplicas, tags paramétrables, ressources, quotas | §13 |
| Refus lors du dépassement de quota | Test de montée en charge DEV | §14 |
| Volume persistant | PVC indépendant par environnement | §14 |
| Nagios et alerte de panne | Contrôles HTTP/TCP et simulation | §15 |

## 4. Architecture globale

```mermaid
flowchart LR
    U[Étudiant / Entreprise / Administration] --> F[Interface Next.js]
    F --> A[API REST Next.js]
    A --> D[(MySQL)]
    D --> V[(Volume persistant)]
```

L’architecture recommandée distingue frontend, backend et base de données. Notre choix conserve cette séparation logique, mais regroupe frontend et API dans un seul conteneur Next.js. MySQL reste un composant indépendant. Cette approche réduit le nombre de services à maintenir et évite une configuration CORS supplémentaire ; elle ne permet pas de dimensionner indépendamment le frontend et le backend.

```mermaid
flowchart TD
    G[GitHub] --> J[Jenkins]
    J --> T[Lint, tests, audit, build]
    T --> R[Docker Hub]
    R --> D[Helm DEV]
    D --> S[Smoke tests DEV]
    S --> P{Approbation humaine}
    P -->|Acceptée| H[Helm PROD]
    H --> Q[Smoke tests PROD]
    N[Nagios] -. Contrôles .-> D
    N -. Contrôles .-> H
```

## 5. Technologies et organisation du dépôt

| Couche | Technologie | Rôle |
|---|---|---|
| Interface | Next.js 15, React 19, TypeScript, Tailwind CSS | Interface et navigation |
| Backend | Next.js Route Handlers, Node.js | API REST et règles métier |
| Données | MySQL 8.4, mysql2 | Stockage relationnel |
| Authentification | jose, bcryptjs | JWT et hachage des mots de passe |
| Versionnement | Git, GitHub | Collaboration et traçabilité |
| Packaging | Docker, Docker Compose, Docker Hub | Images et exécution locale |
| Automatisation | Jenkins | Pipeline CI/CD |
| Orchestration | Minikube, Kubernetes, Helm | Déploiements paramétrés |
| Supervision | Nagios Core 4.4.6 | Disponibilité et alertes |

```text
stage-platform/
├── app/                    # Interface et API REST
│   └── api/                # Routes métier et health check
├── lib/                    # Authentification, validation, accès SQL
├── database/init.sql       # Schéma relationnel
├── helm/stage-platform/    # Chart et valeurs DEV/PROD
├── jenkins/                # Image et Compose Jenkins
├── monitoring/nagios/      # Supervision et documentation
├── scripts/                # Seed, déploiement, smoke tests
├── tests/                  # Tests unitaires et intégration
├── public/                 # Ressources statiques
├── Dockerfile
├── docker-compose.yml
├── Jenkinsfile
├── .env.example
└── README.md
```

## 6. Conception fonctionnelle et données

| Profil | Responsabilités |
|---|---|
| Étudiant | Consulter les offres, postuler, suivre les décisions, demander une convention après acceptation |
| Entreprise | Publier et gérer ses offres, consulter les candidatures reçues, accepter ou refuser |
| Administration | Consulter les conventions et les valider ou les refuser |

```mermaid
sequenceDiagram
    participant E as Entreprise
    participant S as StageConnect
    participant T as Étudiant
    participant A as Administration
    E->>S: Publier une offre
    T->>S: Consulter et postuler
    E->>S: Accepter la candidature
    T->>S: Demander une convention
    A->>S: Valider la convention
    S-->>T: Statut actualisé
```

Une candidature commence à `PENDING` et devient `ACCEPTED` ou `REJECTED`. Une convention commence à `PENDING` et devient `VALIDATED` ou `REJECTED`. Les décisions terminales ne sont pas modifiables par le parcours normal testé.

```mermaid
erDiagram
    USERS ||--o{ OFFERS : publie
    USERS ||--o{ APPLICATIONS : soumet
    OFFERS ||--o{ APPLICATIONS : recoit
    APPLICATIONS ||--o| CONVENTIONS : donne_lieu
    USERS {
        int id PK
        string name
        string email UK
        string password
        string role
    }
    OFFERS {
        int id PK
        string title
        text description
        string location
        date deadline
        int company_id FK
    }
    APPLICATIONS {
        int id PK
        int student_id FK
        int offer_id FK
        string status
    }
    CONVENTIONS {
        int id PK
        int application_id FK
        string status
    }
```

Les clés étrangères garantissent la cohérence des relations. Une contrainte unique sur le couple étudiant/offre empêche les candidatures en double ; une autre sur `application_id` empêche plusieurs conventions pour une même candidature. Le schéma de référence est [database/init.sql](database/init.sql).

![Connexion à StageConnect : point d’entrée commun aux trois rôles.](docs/images/01-login.png)

*Connexion à StageConnect : point d’entrée commun aux trois rôles.*

![Espace étudiant : indicateurs, suivi des candidatures et parcours métier.](docs/images/02-student.png)

*Espace étudiant : indicateurs, suivi des candidatures et parcours métier.*

![Catalogue étudiant : recherche, filtres et possibilité de candidater.](docs/images/22-student-offers.png)

*Catalogue étudiant : recherche, filtres et possibilité de candidater.*

![Espace entreprise : suivi des offres, candidatures et conventions.](docs/images/03-company.png)

*Espace entreprise : suivi des offres, candidatures et conventions.*

![Formulaire de publication d’une offre par une entreprise.](docs/images/21-publish-offer.png)

*Formulaire de publication d’une offre par une entreprise.*

![Espace administration : vue globale des indicateurs de la plateforme.](docs/images/04-admin.png)

*Espace administration : vue globale des indicateurs de la plateforme.*

![Récapitulatif validé avec des comptes de test ; impression possible, sans valeur de convention officielle signée.](docs/images/05-convention.png)

*Récapitulatif validé avec des comptes de test ; impression possible, sans valeur de convention officielle signée.*

## 7. API et sécurité

| Méthode | Route | Usage / accès |
|---|---|---|
| POST | `/api/auth/register` | Inscription étudiant ou entreprise |
| POST | `/api/auth/login` | Authentification |
| GET | `/api/dashboard` | Indicateurs selon le profil |
| GET | `/api/offers` | Consultation et filtres, utilisateur authentifié |
| POST | `/api/offers` | Publication entreprise |
| PUT / DELETE | `/api/offers/{id}` | Modification / suppression par propriétaire |
| GET / POST | `/api/applications` | Consultation selon rôle / candidature étudiant |
| PATCH | `/api/applications/{id}/status` | Décision de l’entreprise concernée |
| GET / POST | `/api/conventions` | Consultation selon rôle / demande étudiant |
| PATCH | `/api/conventions/{id}/status` | Décision administration |
| GET | `/api/health` | Disponibilité application et connexion SQL |

Les mots de passe sont hachés avec bcrypt. Le JWT signé côté serveur permet d’identifier l’utilisateur ; les routes protégées contrôlent également les rôles et la propriété des ressources. Les requêtes SQL paramétrées limitent les injections SQL. Les entrées sont validées côté serveur. Les secrets sont injectés par variables d’environnement, jamais inclus volontairement dans l’image ou dans Git. L’inscription publique ne crée pas de compte administrateur ; celui-ci est initialisé par un script dédié.

Le health check effectue une requête SQL simple et retourne, lorsque tout fonctionne :

```json
{"status":"UP","application":"stage-platform","database":"CONNECTED"}
```

En cas d’échec de connexion à la base, le service renvoie HTTP 503. Ce mécanisme est utilisé par Docker, Kubernetes, les smoke tests et Nagios.

## 8. Collaboration et versionnement

La stratégie utilise `main` pour la version stable, `develop` pour l’intégration et des branches `feature/*` pour les évolutions. Les Pull Requests rendent les changements consultables avant fusion. Les commits décrivent les modifications par domaine.

| Domaine | Contribution principale |
|---|---|
| Backend, SQL, authentification, tests, Docker, Jenkins, Nagios | Nouha Rami |
| Frontend, intégration API, Helm/Kubernetes, amélioration fonctionnelle | Fatima Azahrae Asrih |
| Intégration, validation et documentation | Travail d’équipe |

Cette répartition décrit les responsabilités principales, non une mesure exhaustive des contributions individuelles.

```mermaid
flowchart LR
    F[feature/*] -->|Pull Request| D[develop]
    D -->|Validation Jenkins| M[main]
    M --> V[Tag v1.0.0]
```

![Exemple historique : Pull Request #4 du backend vers develop, avec demande de revue.](docs/images/06-github-pr.png)

*Exemple historique : Pull Request #4 du backend vers develop, avec demande de revue.*

## 9. Installation locale

### Prérequis

Git, Docker avec Compose, Node.js 22 récent (compatible avec le retrait expérimental des types TypeScript), npm et Bash. Pour la partie orchestration : Minikube, kubectl et Helm. Les commandes ci-dessous sont adaptées à Bash / Git Bash.

```bash
git clone https://github.com/noharami-devops/stage-platform.git
cd stage-platform
git checkout v1.0.0
cp .env.example .env
```

Compléter `.env` avant de démarrer : utiliser des valeurs aléatoires distinctes pour `DB_ROOT_PASSWORD`, `DB_PASSWORD`, `JWT_SECRET` (au moins 32 caractères) et `ADMIN_PASSWORD`. Renseigner également les paramètres administrateur et les paramètres de connexion conformément au modèle fourni. Ne jamais publier ce fichier. Pour un démarrage Node local, utiliser `DB_HOST=127.0.0.1`, `DB_PORT=3307`, `DB_USER=stage`, `DB_NAME=stage_db` et, pour ce laboratoire MySQL sans TLS, `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`.

### Exécution avec Docker Compose

```bash
docker compose up -d --build
docker compose ps
```

Après que MySQL est healthy, initialiser l’administrateur depuis l’hôte (Node et dépendances nécessaires) :

```bash
npm ci
npm run seed:admin
curl -fsS http://localhost:3000/api/health
```

Application : <http://localhost:3000>. Les identifiants administrateur sont ceux définis localement, et non des identifiants publics.

### Mode développement

```bash
docker compose stop app
docker compose up -d db
npm ci
npm run seed:admin
npm run dev
```

Le serveur Next.js écoute sur le port 3000. Ne pas exécuter simultanément le conteneur applicatif et le serveur de développement sur ce même port. Pour arrêter Compose sans supprimer les données : `docker compose down` (sans `-v`).

## 10. Conteneurisation Docker

Le [Dockerfile](Dockerfile) utilise une construction multi-stage : installation des dépendances, préparation des dépendances de production, compilation Next.js, puis image d’exécution standalone. L’image finale s’exécute avec l’utilisateur non-root `node`, expose le port 3000 et comporte un health check. Les fichiers `.env`, les dépendances locales et les secrets sont exclus du contexte par `.dockerignore`.

```mermaid
flowchart LR
    D[Dependencies] --> B[Builder]
    P[Production dependencies] --> R[Runner non-root]
    B -->|Standalone et assets| R
    R --> I[Image Docker]
```

Docker Compose démarre l’application et MySQL sur un réseau commun. Le service applicatif attend la disponibilité de la base. Un volume nommé conserve les données MySQL et le script SQL initialise une base vide au premier démarrage.

```bash
docker build -t stage-platform:local .
docker compose ps
docker pull noharami/stage-platform:1.0.0-6-d3cf20b
```

La dernière commande récupère l’image validée ; elle ne suffit pas à démarrer l’application sans base et configuration.

![Publication initiale des tags DEV et PROD sur Docker Hub (avant les tags générés par Jenkins).](docs/images/08-dockerhub.png)

*Publication initiale des tags DEV et PROD sur Docker Hub (avant les tags générés par Jenkins).*

## 11. Pipeline Jenkins CI/CD

Le [Jenkinsfile](Jenkinsfile) définit une pipeline déclarative. Jenkins utilise une image personnalisée contenant Node.js, Git, Docker CLI, kubectl et Helm. Le conteneur accède au moteur Docker via son socket et au cluster via un kubeconfig stocké comme credential Jenkins. Les identifiants Docker Hub sont également gérés par Jenkins Credentials.

| # | Stage | Objectif |
|---:|---|---|
| 1 | Checkout SCM | Récupérer le commit et calculer le tag d’image |
| 2 | Install Dependencies | Installation déterministe avec npm ci |
| 3 | Code Quality | Vérification ESLint |
| 4 | Unit Tests | Tests auth et validation |
| 5 | Dependency Audit | Audit npm, seuil high, retry |
| 6 | Build Application | Compiler Next.js |
| 7 | Docker Build | Construire l’artefact conteneurisé |
| 8 | Integration Tests | Tester l’image avec une base isolée |
| 9 | Docker Push | Publier l’image testée |
| 10 | Validate Helm Chart | Vérifier scripts, lint et rendu Helm |
| 11 | Deploy DEV | Installer ou mettre à jour la release DEV |
| 12 | Smoke Tests DEV | Vérifier disponibilité, réplicas, image, frontend et API/DB |
| 13 | Production Approval | Autoriser explicitement la promotion |
| 14 | Deploy PROD | Déployer le même artefact en PROD |
| 15 | Smoke Tests PROD | Vérifier la nouvelle version PROD |

Les paramètres `DEPLOY_DEV` et `DEPLOY_PROD` contrôlent les déploiements. PROD exige DEV. L’approbation expire après 30 minutes ; un échec bloque les stages suivants. Le tag est construit à partir de la version, du numéro de build et du commit court. L’image est construite une fois puis promue sans reconstruction entre les environnements.

### Configuration du serveur Jenkins

Le dossier [jenkins/](jenkins/) contient le Dockerfile et le Compose. Sur une installation neuve, démarrer Minikube avec le driver Docker, créer le volume externe `stage-jenkins-home`, définir `DOCKER_GID` selon le groupe du socket Docker (0 dans le laboratoire Windows), puis lancer le Compose Jenkins :

```bash
minikube start --driver=docker
docker volume create stage-jenkins-home
export DOCKER_GID=0  # valeur du laboratoire ; adapter sur Linux
docker compose -f jenkins/docker-compose.yml up -d --build
```

Accéder à <http://localhost:8085>, terminer l’assistant Jenkins, installer les plugins Pipeline, Git, Credentials Binding et Stage View. Créer les credentials `dockerhub-credentials` (utilisateur et token d’écriture) et `minikube-kubeconfig` (fichier secret). Le kubeconfig doit contenir les certificats intégrés et pointer vers l’API Minikube accessible depuis le conteneur (port interne 8443 dans notre montage). Créer un job Pipeline script from SCM, dépôt GitHub, branche `*/main`, script `Jenkinsfile`. Préparer les namespaces et secrets décrits au §13 avant un build avec déploiement. Le compte Docker Hub doit avoir le droit de publier dans le dépôt configuré ; un autre utilisateur devra adapter `IMAGE_REPOSITORY` dans son fork.

![Build #6 : les 15 stages métier et les actions post-exécution sont au vert.](docs/images/09-jenkins-pipeline.png)

*Build #6 : les 15 stages métier et les actions post-exécution sont au vert.*

![Exemple historique du build #4 : approbation humaine avant promotion en PROD.](docs/images/11-production-approval.png)

*Exemple historique du build #4 : approbation humaine avant promotion en PROD.*

## 12. Tests et qualité

| Niveau | Vérification | Résultat build #6 |
|---|---|---|
| Statique | ESLint | Réussi |
| Unitaire | Authentification et validation | 7/7 |
| Intégration | API, rôles, règles métier, erreurs et statuts | 30/30 |
| Dépendances | npm audit --audit-level=high | 0 vulnérabilité signalée |
| Packaging | Build Next.js et Docker | Réussi |
| Déploiement | Smoke tests DEV / PROD | 10/10 |

```bash
npm ci
npm run lint
node --experimental-strip-types --test tests/auth.test.mjs tests/validation.test.mjs
npm audit --audit-level=high --registry=https://registry.npmjs.org/
npm run build
bash tests/run-integration.sh
```

Le script d’intégration crée un réseau Docker et une base MySQL temporaires, importe le schéma, démarre l’image applicative, initialise un administrateur de test et exécute les scénarios API. Les ressources temporaires sont nettoyées à la sortie. Cela évite de modifier les données DEV ou PROD. Les scénarios couvrent notamment les accès non autorisés, la gestion des offres, les candidatures, les conventions et les transitions de statut. Les 47 vérifications ne constituent pas une mesure de couverture du code.

![Exemple historique de smoke tests DEV : les cinq contrôles passent.](docs/images/12-tests.png)

*Exemple historique de smoke tests DEV : les cinq contrôles passent.*

## 13. Kubernetes et Helm

Le chart [helm/stage-platform](helm/stage-platform/) déploie un Deployment applicatif, un StatefulSet MySQL, deux Services, un ConfigMap SQL, un PVC issu du volumeClaimTemplate et un ResourceQuota. Les Secrets sont créés séparément. Le Service applicatif est de type NodePort, celui de MySQL de type ClusterIP. La readiness probe interroge `/api/health` afin d’écarter les pods non prêts du trafic.

```mermaid
flowchart TD
    subgraph K[Cluster Minikube]
        subgraph DEV[Namespace dev - quota 4 pods]
            SD[NodePort 30081] --> AD[App x1]
            AD --> DD[Service db / MySQL x1]
            DD --> VD[(PVC 1 Gi)]
        end
        subgraph PROD[Namespace prod - quota 8 pods]
            SP[NodePort 30082] --> AP[App x2]
            AP --> DP[Service db / MySQL x1]
            DP --> VP[(PVC 1 Gi)]
        end
    end
    N[Nagios] -.-> SD
    N -.-> SP
```

| Paramètre | DEV | PROD |
|---|---|---|
| Release | stage-dev | stage-prod |
| Fichier | values-dev.yaml | values-prod.yaml |
| Réplicas app | 1 | 2 |
| CPU request / limit app | 100m / 500m | 200m / 700m |
| Mémoire request / limit app | 128Mi / 512Mi | 256Mi / 768Mi |
| Quota pods | 4 | 8 |
| NodePort | 30081 | 30082 |
| Stockage MySQL | 1Gi RWO | 1Gi RWO |
| Tag configuré par défaut | 1.0.0-dev | 1.0.0-prod |
| Tag effectivement déployé à la livraison | 1.0.0-6-d3cf20b | 1.0.0-6-d3cf20b |

Les tags sont paramétrables indépendamment. Pendant la promotion, DEV reçoit la nouvelle version avant PROD. Le build #3 interrompu à l’approbation a illustré cette différence (`1.0.0-3-2c511d5` en DEV, `1.0.0-1-2ccad81` en PROD). À la livraison finale, les deux tags sont volontairement identiques : c’est la promotion du même artefact testé, et non une absence de séparation des environnements.

### Reproduction sur un cluster neuf

```bash
minikube start --driver=docker
kubectl get nodes
kubectl create namespace dev
kubectl create namespace prod
```

Créer des secrets différents pour chaque namespace, uniquement lors de la première installation. Ne pas régénérer les mots de passe d’une base existante sans procédure de rotation.

```bash
mkdir -p .k8s-secrets
for ENV in dev prod; do
  (umask 077; DB_PASS=$(openssl rand -hex 24)
   printf 'MYSQL_ROOT_PASSWORD=%s\nMYSQL_PASSWORD=%s\nDB_PASSWORD=%s\nJWT_SECRET=%s\n' \
     "$(openssl rand -hex 24)" "$DB_PASS" "$DB_PASS" "$(openssl rand -hex 32)" \
     > ".k8s-secrets/$ENV.env")
  kubectl create secret generic stage-secrets -n "$ENV" \
    --from-env-file=".k8s-secrets/$ENV.env"
done
```

Utiliser Jenkins pour la promotion automatisée ou, pour reproduire manuellement la version validée :

```bash
bash scripts/deploy.sh dev noharami/stage-platform 1.0.0-6-d3cf20b
bash scripts/smoke-test.sh dev noharami/stage-platform:1.0.0-6-d3cf20b
# Après validation DEV :
bash scripts/deploy.sh prod noharami/stage-platform 1.0.0-6-d3cf20b
bash scripts/smoke-test.sh prod noharami/stage-platform:1.0.0-6-d3cf20b
```

Les scripts vérifient le cluster, le chart et les secrets, puis utilisent Helm avec attente du rollout et rollback en cas d’échec de l’upgrade. Initialiser un administrateur dans chaque base si nécessaire :

```bash
for ENV in dev prod; do
  read -r -s -p "Mot de passe admin $ENV : " ADMIN_PASSWORD; echo
  printf '%s\n' "$ADMIN_PASSWORD" | kubectl exec -i -n "$ENV" deployment/stage-app -- sh -c \
    'read -r ADMIN_PASSWORD; export ADMIN_PASSWORD ADMIN_NAME=Administrateur ADMIN_EMAIL=admin@stage-platform.com; node scripts/seed-admin.mjs'
  unset ADMIN_PASSWORD
done
```

Pour accéder aux interfaces depuis Windows, lancer chaque commande dans un terminal distinct :

```bash
kubectl port-forward -n dev svc/stage-app 8086:3000
```

```bash
kubectl port-forward -n prod svc/stage-app 8087:3000
```

DEV : <http://localhost:8086> · PROD : <http://localhost:8087>.

![État final après le build #6 : releases Helm, pods, PVC, quotas et image identique dans DEV et PROD.](docs/images/13-helm-kubernetes.png)

*État final après le build #6 : releases Helm, pods, PVC, quotas et image identique dans DEV et PROD.*

## 14. Quotas et persistance

### Dépassement du ResourceQuota

Le quota DEV limite le nombre total de pods à quatre, y compris MySQL. Avec une base et une application, deux places restent disponibles. La demande de six réplicas applicatifs ne peut donc pas être satisfaite.

```bash
kubectl describe resourcequota -n dev
kubectl scale deployment stage-app -n dev --replicas=6
kubectl get deployment,pods -n dev
kubectl get events -n dev --sort-by=.lastTimestamp
```

Résultat observé : trois pods applicatifs sur six souhaités, un pod MySQL, quota 4/4. Le contrôleur ReplicaSet reçoit une erreur `FailedCreate` / `exceeded quota`. Kubernetes accepte la modification du Deployment mais refuse la création des pods excédentaires. Restaurer ensuite la configuration :

```bash
kubectl scale deployment stage-app -n dev --replicas=1
kubectl rollout status deployment/stage-app -n dev
kubectl describe resourcequota -n dev
```

Le quota revient à 2/4. Cette expérience est à effectuer uniquement en DEV.

![Expérience DEV : quota saturé à 4/4, trois réplicas applicatifs sur six et événements FailedCreate.](docs/images/15-quota-refusal.png)

*Expérience DEV : quota saturé à 4/4, trois réplicas applicatifs sur six et événements FailedCreate.*

### Persistance MySQL

Le StatefulSet utilise un PVC `data-db-0` indépendant dans chaque namespace. Lors de l’expérience, une table temporaire et une ligne de test ont été créées dans DEV. Le pod MySQL a ensuite été supprimé, recréé par le StatefulSet, puis la même ligne a été relue. Le PVC est resté associé au même volume. La table de test a été supprimée après validation.

```bash
kubectl get pvc -n dev
kubectl get pvc -n prod
# Démonstration DEV uniquement, après création d'une donnée de test :
kubectl delete pod db-0 -n dev
kubectl rollout status statefulset/db -n dev
kubectl rollout status deployment/stage-app -n dev
kubectl get pvc -n dev
```

Le stockage persistant protège contre le remplacement du pod, pas contre la perte du disque ou du cluster. Une sauvegarde externe reste nécessaire.

![Expérience DEV : la ligne de test est relue après suppression et recréation du pod MySQL.](docs/images/16-persistence.png)

*Expérience DEV : la ligne de test est relue après suppression et recréation du pod MySQL.*

## 15. Supervision Nagios

Nagios Core est exécuté dans un conteneur distinct sur le réseau Docker Minikube. Il surveille deux hôtes logiques correspondant aux environnements DEV et PROD, qui partagent le même nœud physique. Les contrôles sont configurés dans [monitoring/nagios/config](monitoring/nagios/config/).

| Service par environnement | Contrôle |
|---|---|
| HTTP Availability | Réponse HTTP 200 de `/` |
| API Health | HTTP 200 et statut UP sur `/api/health` |
| Database Connectivity | Présence de database CONNECTED dans le health check (contrôle indirect SQL) |
| TCP Port | Accessibilité du NodePort 30081 ou 30082 |

Les checks sont périodiques (intervalle d’une minute, trois tentatives avant confirmation HARD). L’interface et les journaux exposent les changements d’état. Les notifications sont configurées côté Nagios, mais aucun acheminement externe par e-mail n’est démontré.

### Démarrage

```bash
cp monitoring/nagios/.env.example monitoring/nagios/.env
# Renseigner NAGIOS_ADMIN_PASSWORD avec un mot de passe fort.
docker compose --env-file monitoring/nagios/.env \
  -f monitoring/nagios/docker-compose.yml up -d --build
```

Accéder à <http://localhost:8088/nagios4/> avec `nagiosadmin` et le mot de passe local. Voir également la [documentation Nagios du projet](monitoring/nagios/README.md).

### Simulation de panne

```bash
kubectl scale deployment stage-app -n dev --replicas=0
# Observer les contrôles DEV dans Nagios ; PROD doit rester disponible.
kubectl scale deployment stage-app -n dev --replicas=1
kubectl rollout status deployment/stage-app -n dev
MSYS_NO_PATHCONV=1 docker exec stage-nagios grep 'SERVICE ALERT' /var/log/nagios4/nagios.log
```

L’expérience a montré des états CRITICAL SOFT sur les quatre services DEV, puis leur retour à OK après restauration. PROD est resté opérationnel dans les observations disponibles. La restauration a eu lieu avant confirmation HARD ; aucun envoi de notification externe n’est revendiqué. Pour une démonstration HARD, attendre trois échecs consécutifs avant restauration, uniquement en DEV.

![État final : deux hôtes UP et huit services OK.](docs/images/17-nagios-ok.png)

*État final : deux hôtes UP et huit services OK.*

![Panne simulée : quatre services DEV CRITICAL, quatre services PROD OK.](docs/images/18-nagios-critical.png)

*Panne simulée : quatre services DEV CRITICAL, quatre services PROD OK.*

![Après restauration du service DEV : retour des huit contrôles à OK.](docs/images/19-nagios-recovery.png)

*Après restauration du service DEV : retour des huit contrôles à OK.*

## 16. Incidents et résolution

| Incident | Analyse | Résolution / enseignement |
|---|---|---|
| Timeout Docker Hub, build #5 | Délai de réponse dépassé pendant le push ; cause réseau exacte non établie | Push manuel réussi puis réexécution complète #6 ; déploiements bloqués au premier échec |
| Expiration de l’approbation, build #3 | Délai de 30 minutes dépassé | Nouvelle exécution et approbation dans le délai ; PROD préservé |
| Connexion MySQL | Récupération de clé publique refusée dans le laboratoire | Option explicite de connexion locale ; TLS recommandé hors laboratoire |
| Accès Nagios aux fichiers d’état | Permissions insuffisantes | Correction des permissions et validation de la configuration |

Ces incidents montrent l’intérêt des barrières de validation et de la séparation des environnements. Le succès d’une compilation ne suffit pas à garantir une livraison réussie.

## 17. Résultats et livraison

| Élément | DEV | PROD |
|---|---|---|
| Révision Helm finale | 5 | 3 |
| Pods applicatifs prêts | 1/1 | 2/2 |
| MySQL | 1/1 | 1/1 |
| PVC | Bound | Bound |
| Quota utilisé | 2/4 | 3/8 |
| Smoke tests | 5/5 | 5/5 |
| Nagios | 4/4 OK | 4/4 OK |

**Traçabilité de la livraison :** build Jenkins #6, commit testé `d3cf20b`, image `noharami/stage-platform:1.0.0-6-d3cf20b`, commit de fusion `3b9b2e2`, tag Git `v1.0.0`. La comparaison du contenu entre le commit testé et le commit de fusion n’a retourné aucune différence. Jenkins a ensuite été configuré sur `main` ; le build #6 reste celui réalisé sur `develop` avant fusion.

```bash
helm list -A
for ENV in dev prod; do
  kubectl get deployments,pods,svc,pvc -n "$ENV"
  kubectl get resourcequota -n "$ENV"
  kubectl get deployment stage-app -n "$ENV" \
    -o jsonpath='{.spec.template.spec.containers[0].image}'
  echo
done
```



## 18. Scénario de démonstration

| Séquence | Action | Résultat attendu |
|---|---|---|
| 1 | Entreprise publie une offre | Offre visible |
| 2 | Étudiant postule | Candidature PENDING |
| 3 | Entreprise accepte | Candidature ACCEPTED |
| 4 | Étudiant demande une convention | Convention PENDING |
| 5 | Administration valide | Convention VALIDATED |
| 6 | Présenter GitHub et Jenkins #6 | Traçabilité, 15 stages réussis |
| 7 | Présenter Helm DEV/PROD | Deux releases et configurations distinctes |
| 8 | Démontrer le quota DEV | Refus de création des pods excédentaires |
| 9 | Présenter la preuve de persistance | Donnée conservée après recréation |
| 10 | Simuler une panne DEV puis restaurer | Nagios détecte la panne et le retour à OK |

Préparer des comptes de démonstration et les port-forwards avant la soutenance. Éviter les opérations destructrices en PROD. Ne pas interrompre un déploiement Jenkins en cours par un test de panne.

## 19. Limites et perspectives

- Minikube mono-nœud : deux réplicas applicatifs ne garantissent pas la disponibilité en cas de panne du nœud ; MySQL reste mono-instance par environnement.
- Le socket Docker et le kubeconfig administrateur donnent des privilèges importants à Jenkins. Une installation réelle nécessite des agents isolés, RBAC minimal et secrets à portée réduite.
- Les secrets Kubernetes ne sont pas chiffrés par le simple encodage base64. Prévoir chiffrement au repos, gestionnaire de secrets et rotation.
- L’option de récupération de clé publique MySQL est adaptée au laboratoire ; utiliser TLS avec validation de certificat en production.
- Le script d’initialisation SQL ne remplace pas un système de migrations versionnées. Prévoir sauvegardes, restauration testée et migrations.
- L’audit npm ne couvre pas toutes les vulnérabilités : ajouter SAST, scan d’image, DAST et gestion de la chaîne d’approvisionnement.
- Le rollback Helm couvre les échecs de déploiement ; un échec de smoke test après upgrade ne déclenche pas actuellement de rollback automatique dédié.
- Nagios contrôle la disponibilité, pas l’ensemble des performances ou événements de sécurité. Ajouter métriques, logs centralisés et notifications externes.
- Prévoir des tests de charge, une couverture de code mesurée et des tests navigateur de bout en bout.

## 20. Conclusion et références

StageConnect démontre l’intégration des pratiques DevOps sur un cycle de livraison complet, du versionnement à la supervision. La séparation DEV/PROD, les tests automatisés, la promotion contrôlée, les quotas et la persistance répondent aux objectifs pédagogiques du mini-projet. La version stable est publiée et la chaîne a été validée dans le laboratoire. Les limites identifiées constituent des pistes d’évolution vers une infrastructure réellement exploitable en production.

Documentation de référence : [Next.js](https://nextjs.org/docs), [Docker](https://docs.docker.com/), [Jenkins](https://www.jenkins.io/doc/), [Kubernetes](https://kubernetes.io/docs/), [Helm](https://helm.sh/docs/), [Nagios Core](https://www.nagios.org/documentation/), [MySQL](https://dev.mysql.com/doc/). Cahier des charges : mini-projet DevOps II, groupe 8, Faculté Polydisciplinaire de Larache.

---

*StageConnect — Mini-projet académique DevOps II, groupe 8.*
