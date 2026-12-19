

\# StageConnect - Nagios Monitoring



\## 1. Objective



This module provides continuous monitoring of the StageConnect

development and production environments deployed on Kubernetes.



\## 2. Technologies



\- Nagios Core 4.4.6

\- Apache HTTP Server

\- Nagios Monitoring Plugins

\- Docker and Docker Compose

\- Kubernetes and Minikube



\## 3. Architecture



Nagios runs in a dedicated Docker container connected to the

Minikube Docker network.



| Environment | Host | NodePort |

|-------------|------|----------|

| DEV | minikube | 30081 |

| PROD | minikube | 30082 |



The Kubernetes API port 8443 is used for host availability checks.



\## 4. Monitored services



Each environment has four monitoring checks:



\- HTTP Availability: frontend availability.

\- API Health: backend health endpoint.

\- Database Connectivity: indirect MySQL verification through the API.

\- TCP Port: Kubernetes NodePort accessibility.



A total of eight services are monitored.



\## 5. Alert management



\- Check interval: 1 minute.

\- Retry interval: 1 minute.

\- Maximum check attempts: 3.

\- Warning response time: 2 seconds.

\- Critical response time: 5 seconds.



Persistent failures transition from SOFT to HARD states.

Alerts are available in the Nagios dashboard and log files.



Email delivery is not configured.



\## 6. Project structure



&#x20;   monitoring/nagios/

&#x20;   |-- Dockerfile

&#x20;   |-- docker-compose.yml

&#x20;   |-- entrypoint.sh

&#x20;   |-- .dockerignore

&#x20;   |-- .env.example

&#x20;   |-- README.md

&#x20;   `-- config/

&#x20;       |-- apache-nagios.conf

&#x20;       |-- commands.cfg

&#x20;       |-- hosts.cfg

&#x20;       `-- services.cfg



\## 7. Prerequisites



\- Docker and Docker Compose

\- Running Minikube cluster

\- Minikube Docker network

\- Node.js for local password generation

\- StageConnect Kubernetes deployments for successful application checks



\## 8. Installation



Run the following commands from the repository root:



&#x20;   minikube start --driver=docker



&#x20;   printf 'NAGIOS\_ADMIN\_PASSWORD=%s\\n' "$(node -e "console.log(require('node:crypto').randomBytes(18).toString('hex'))")" > monitoring/nagios/.env



&#x20;   docker compose --env-file monitoring/nagios/.env -f monitoring/nagios/docker-compose.yml up -d --build



Dashboard:



http://localhost:8088/nagios4/



Username: nagiosadmin



Password: locally generated password stored in .env.



\## 9. Configuration validation



&#x20;   docker exec stage-nagios nagios4 -v /etc/nagios4/nagios.cfg



On Windows Git Bash, use MSYS\_NO\_PATHCONV=1

before the Docker command if necessary.



Expected result:



&#x20;   Total Warnings: 0

&#x20;   Total Errors: 0



\## 10. Data persistence



Two Docker volumes preserve monitoring data:



\- stage-nagios-data: /var/lib/nagios4

\- stage-nagios-logs: /var/log/nagios4



The log volume persistence has been tested successfully

after container recreation.



\## 11. Security



\- Web interface protected by authentication.

\- Dashboard exposed only on localhost.

\- Password excluded from Git and Docker build context.

\- Restricted filesystem permissions.

\- MySQL is not exposed for monitoring purposes.



\## 12. Validation results



Completed:



\- Nagios installation and configuration.

\- Apache authentication.

\- Custom monitoring checks.

\- Minikube network connectivity.

\- SOFT and HARD alert detection.

\- Persistent log volume test.



Pending final Kubernetes integration:



\- Successful DEV and PROD health checks.

\- Application failure simulation.

\- Service recovery validation.



\## 13. Stop monitoring



&#x20;   docker compose --env-file monitoring/nagios/.env -f monitoring/nagios/docker-compose.yml down



Do not use down -v unless monitoring data must be deleted.
