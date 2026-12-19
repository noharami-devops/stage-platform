
FROM debian:bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        nagios4 \
        nagios4-cgi \
        monitoring-plugins-basic \
        apache2 \
        apache2-utils \
        libapache2-mod-php \
        curl \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN a2enmod cgi rewrite auth_basic \
    && a2enconf nagios4-cgi

COPY config/apache-nagios.conf \
    /etc/apache2/conf-available/nagios4-cgi.conf

RUN sed -i 's/^use_authentication=0/use_authentication=1/' \
        /etc/nagios4/cgi.cfg \
    && sed -i 's/^check_external_commands=.*/check_external_commands=1/' \
        /etc/nagios4/nagios.cfg

RUN echo "ServerName localhost" \
    > /etc/apache2/conf-available/servername.conf \
    && a2enconf servername

COPY entrypoint.sh /usr/local/bin/entrypoint.sh

RUN sed -i 's/\r$//' /usr/local/bin/entrypoint.sh \
    && chmod +x /usr/local/bin/entrypoint.sh


# StageConnect monitoring configuration
COPY config/commands.cfg /etc/nagios4/conf.d/stage-commands.cfg
COPY config/hosts.cfg /etc/nagios4/conf.d/stage-hosts.cfg
COPY config/services.cfg /etc/nagios4/conf.d/stage-services.cfg

# Disable default localhost monitoring
RUN sed -i '\|^cfg_file=/etc/nagios4/objects/localhost.cfg$|d' \
    /etc/nagios4/nagios.cfg

# Validate monitoring configuration
RUN nagios4 -v /etc/nagios4/nagios.cfg

EXPOSE 80

ENTRYPOINT ["/bin/bash", "/usr/local/bin/entrypoint.sh"]
