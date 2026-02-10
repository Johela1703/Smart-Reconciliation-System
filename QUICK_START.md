# Quick Start Guide

## Prerequisites
- Node.js 16+ installed
- MongoDB installed and running

## Installation (5 minutes)

### 1. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (new terminal)
cd frontend
npm install
```

### 2. Configure Environment

```bash
# In backend directory
cp .env.example .env

# Edit .env if needed (defaults work for local development)
```

### 3. Start MongoDB

```bash
# Make sure MongoDB is running
# Windows: MongoDB should start automatically if installed as a service
# Mac: brew services start mongodb-community
# Linux: sudo systemctl start mongod
```

### 4. Seed System Records (Optional but Recommended)

```bash
# In backend directory
node scripts/seedSystemRecords.js
```

### 5. Start the Application

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

## Access the Application

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000

## First Steps

1. **Register an Account**
   - Go to http://localhost:3000/register
   - Create an admin account to access all features

2. **Upload Sample Data**
   - Navigate to Upload page
   - Upload `backend/sample-data/upload-sample.csv`
   - Map columns: Transaction ID, Amount, Reference Number, Date
   - Click "Start Processing"

3. **View Results**
   - Check Dashboard for summary metrics
   - Go to Reconciliation to see detailed results
   - Try manual resolution for unmatched records

4. **Explore Features**
   - Dashboard with charts
   - File upload with preview
   - Reconciliation results with filtering
   - Audit timeline
   - Manual record correction

## Sample Login Credentials

After registration, you can create users with these roles:
- **Admin**: Full access (upload, reconcile, view audit logs)
- **Analyst**: Can upload and reconcile
- **Viewer**: Read-only access

## Troubleshooting

**MongoDB Connection Error:**
```bash
# Check if MongoDB is running
mongosh
# If it connects, MongoDB is running
```

**Port Already in Use:**
```bash
# Backend port 5000 already in use:
# Kill the process or change PORT in .env

# Frontend port 3000 already in use:
# Vite will automatically suggest another port
```

**Module Not Found:**
```bash
# Re-install dependencies
cd backend && npm install
cd frontend && npm install
```

## Next Steps

- Read [README.md](README.md) for detailed documentation
- Check [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for API reference
- See [DEPLOYMENT.md](DEPLOYMENT.md) for production deployment

## Need Help?

- Check backend console for error logs
- Check frontend browser console
- Verify all prerequisites are installed
- Ensure MongoDB is running

---

**Estimated Setup Time:** 5-10 minutes

Enjoy using the Smart Reconciliation & Audit System! 🚀
