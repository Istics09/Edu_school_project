FROM php:8.2-apache

RUN apt-get update && apt-get install -y libsqlite3-dev && rm -rf /var/lib/apt/lists/*
RUN docker-php-ext-install pdo pdo_sqlite

RUN a2enmod rewrite

RUN mkdir -p /var/www/html/data/uploads && \
    chown -R www-data:www-data /var/www/html && \
    chmod -R 777 /var/www/html/data

EXPOSE 80
CMD ["apache2-foreground"]