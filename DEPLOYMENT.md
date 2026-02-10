# Deployment Guide - Smart Reconciliation & Audit System

## Prerequisites

- Node.js 16+ installed
- MongoDB 5+ installed and running
- Git installed
- Valid domain (for production)
- SSL certificate (recommended for production)

## Local Development Deployment

### 1. Environment Setup

**Backend (.env):**
\`\`\`env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/reconciliation_db
JWT_SECRET=your_jwt_secret_key_change_this_in_production
JWT_EXPIRE=7d
MAX_FILE_SIZE=52428800
ALLOWED_FILE_TYPES=csv,xlsx,xls
\`\`\`

### 2. Install Dependencies & Start

\`\`\`bash
# Backend
cd backend
npm install
npm run dev

# Frontend (in another terminal)
cd frontend
npm install
npm run dev
\`\`\`

### 3. Initial Data Setup

First, you need to load system records:

\`\`\`bash
# From project root, you can manually upload backend/sample-data/system-records.csv
# through the UI after logging in as an admin
\`\`\`

Alternatively, create a seed script:

\`\`\`javascript
// backend/scripts/seed.js
const mongoose = require('mongoose');
const Record = require('../models/Record');
const csv = require('csv-parser');
const fs = require('fs');
require('dotenv').config();

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const records = [];
  
  fs.createReadStream('./sample-data/system-records.csv')
    .pipe(csv())
    .on('data', (row) => {
      records.push({
        transactionId: row['Transaction ID'],
        amount: parseFloat(row.Amount),
        referenceNumber: row['Reference Number'],
        transactionDate: new Date(row.Date),
        recordType: 'SYSTEM'
      });
    })
    .on('end', async () => {
      await Record.insertMany(records);
      console.log('System records seeded');
      process.exit();
    });
});
\`\`\`

Run with: `node backend/scripts/seed.js`

---

## Production Deployment

### Option 1: Traditional VPS (Ubuntu/Debian)

#### 1. Server Setup

\`\`\`bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install MongoDB
wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | sudo apt-key add -
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu focal/mongodb-org/6.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-6.0.list
sudo apt update
sudo apt install -y mongodb-org
sudo systemctl start mongod
sudo systemctl enable mongod

# Install PM2
sudo npm install -g pm2

# Install Nginx
sudo apt install -y nginx
\`\`\`

#### 2. Deploy Application

\`\`\`bash
# Clone repository
cd /var/www
sudo git clone <your-repo-url> reconciliation
cd reconciliation

# Backend setup
cd backend
sudo npm install --production
sudo cp .env.example .env
sudo nano .env  # Edit with production values

# Frontend setup
cd ../frontend
sudo npm install
sudo npm run build  # Creates production build

# Start backend with PM2
cd ../backend
pm2 start server.js --name reconciliation-api
pm2 save
pm2 startup
\`\`\`

#### 3. Nginx Configuration

\`\`\`nginx
# /etc/nginx/sites-available/reconciliation
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /var/www/reconciliation/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    client_max_body_size 50M;
}
\`\`\`

Enable site:
\`\`\`bash
sudo ln -s /etc/nginx/sites-available/reconciliation /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
\`\`\`

#### 4. SSL with Let's Encrypt

\`\`\`bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
\`\`\`

---

### Option 2: Docker Deployment

#### 1. Create Dockerfiles

**Backend Dockerfile:**
\`\`\`dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 5000

CMD ["node", "server.js"]
\`\`\`

**Frontend Dockerfile:**
\`\`\`dockerfile
# frontend/Dockerfile
FROM node:18-alpine as build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
\`\`\`

**Frontend nginx.conf:**
\`\`\`nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://backend:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
\`\`\`

#### 2. Docker Compose

\`\`\`yaml
# docker-compose.yml
version: '3.8'

services:
  mongodb:
    image: mongo:6.0
    container_name: reconciliation-mongodb
    restart: always
    volumes:
      - mongodb_data:/data/db
    environment:
      - MONGO_INITDB_DATABASE=reconciliation_db
    ports:
      - "27017:27017"

  backend:
    build: ./backend
    container_name: reconciliation-backend
    restart: always
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongodb:27017/reconciliation_db
      - JWT_SECRET=${JWT_SECRET}
      - JWT_EXPIRE=7d
    depends_on:
      - mongodb
    volumes:
      - ./backend/uploads:/app/uploads

  frontend:
    build: ./frontend
    container_name: reconciliation-frontend
    restart: always
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  mongodb_data:
\`\`\`

#### 3. Deploy with Docker

\`\`\`bash
# Create .env file
echo "JWT_SECRET=$(openssl rand -base64 32)" > .env

# Build and start
docker-compose up -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
\`\`\`

---

### Option 3: Cloud Platform (Render/Heroku)

#### Render Deployment

**Backend (render.yaml):**
\`\`\`yaml
services:
  - type: web
    name: reconciliation-api
    env: node
    buildCommand: cd backend && npm install
    startCommand: cd backend && npm start
    envVars:
      - key: NODE_ENV
        value: production
      - key: MONGODB_URI
        fromDatabase:
          name: reconciliation-db
          property: connectionString
      - key: JWT_SECRET
        generateValue: true

  - type: web
    name: reconciliation-frontend
    env: static
    buildCommand: cd frontend && npm install && npm run build
    staticPublishPath: frontend/dist
    routes:
      - type: rewrite
        source: /api/*
        destination: https://reconciliation-api.onrender.com/api/*

databases:
  - name: reconciliation-db
    databaseName: reconciliation
\`\`\`

---

## Post-Deployment Setup

### 1. Create Admin User

Access the application and register the first user with admin role.

### 2. Load System Records

Upload `backend/sample-data/system-records.csv` through the UI.

### 3. Test Upload

Upload `backend/sample-data/upload-sample.csv` to verify reconciliation works.

---

## Monitoring & Maintenance

### PM2 Monitoring

\`\`\`bash
pm2 monit
pm2 logs reconciliation-api
pm2 restart reconciliation-api
\`\`\`

### MongoDB Backup

\`\`\`bash
# Backup
mongodump --db reconciliation_db --out /backup/$(date +%Y%m%d)

# Restore
mongorestore --db reconciliation_db /backup/20240209/reconciliation_db
\`\`\`

### Log Rotation

Add to `/etc/logrotate.d/reconciliation`:
\`\`\`
/var/www/reconciliation/backend/*.log {
    daily
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
}
\`\`\`

---

## Security Checklist

- [ ] Change JWT_SECRET to strong random string
- [ ] Enable HTTPS with SSL certificate
- [ ] Set proper CORS origins
- [ ] Configure MongoDB authentication
- [ ] Set up firewall (ufw)
- [ ] Enable rate limiting
- [ ] Regular security updates
- [ ] Implement backup strategy
- [ ] Monitor logs for suspicious activity
- [ ] Use environment variables for sensitive data

---

## Troubleshooting

### Backend won't start
- Check MongoDB connection
- Verify .env file exists and is correctly configured
- Check port 5000 is not in use: `sudo lsof -i :5000`

### File uploads failing
- Check uploads directory permissions: `sudo chmod 755 backend/uploads`
- Verify MAX_FILE_SIZE in .env
- Check Nginx client_max_body_size

### Frontend can't reach API
- Verify proxy configuration in vite.config.js or nginx
- Check CORS settings in backend
- Inspect browser console for errors

---

## Scaling Considerations

For high-load scenarios:

1. **Load Balancing**: Use Nginx or AWS ALB with multiple backend instances
2. **Database**: MongoDB replica set or sharding
3. **File Processing**: Redis + Bull for job queue
4. **Caching**: Redis for frequently accessed data
5. **CDN**: Cloudflare or AWS CloudFront for static assets
6. **Monitoring**: Sentry, DataDog, or New Relic

---

**Deployment Complete!** 🎉

Your Smart Reconciliation & Audit System should now be live and accessible.
