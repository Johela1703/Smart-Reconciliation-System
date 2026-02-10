# Smart Reconciliation & Audit System

A comprehensive full-stack MERN application for smart transaction reconciliation with complete audit trail functionality.

## 🎯 Features

- **Smart Reconciliation Engine**: Configurable matching rules for exact, partial, and duplicate detection
- **Async File Processing**: Handle up to 50,000 records without blocking
- **Complete Audit Trail**: Immutable audit logs tracking all system changes
- **Role-Based Access Control**: Admin, Analyst, and Viewer roles
- **Interactive Dashboard**: Real-time metrics with charts and filters
- **Column Mapping**: Flexible field mapping for uploaded files
- **Manual Resolution**: Ability to manually resolve mismatches with audit trail
- **Idempotent Uploads**: Prevent duplicate processing of same files

## 🏗️ Architecture

### Backend (Node.js + Express)
- **Models**: User, UploadJob, Record, ReconciliationResult, AuditLog
- **Async Processing**: Non-blocking file upload and reconciliation
- **Configurable Rules**: Reconciliation logic defined in config files
- **Audit Middleware**: Automatic audit log creation for all operations

### Frontend (React + Vite)
- **State Management**: Zustand for global state
- **Charts**: Recharts for data visualization
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **API Client**: Axios with interceptors

### Database (MongoDB)
- **Indexes**: Optimized for transaction lookups
- **Collections**: 5 main collections with proper relationships
- **Audit Logs**: Immutable collection with update prevention

## 📋 Prerequisites

- Node.js >= 16.x
- MongoDB >= 5.x
- npm or yarn

## 🚀 Installation & Setup

### 1. Clone the Repository
\`\`\`bash
cd "Smart Reconciliation & Audit System"
\`\`\`

### 2. Backend Setup
\`\`\`bash
cd backend
npm install

# Create .env file
cp .env.example .env

# Edit .env with your configuration:
# - Set MONGODB_URI to your MongoDB connection string
# - Set JWT_SECRET to a secure random string
# - Adjust other settings as needed
\`\`\`

### 3. Frontend Setup
\`\`\`bash
cd ../frontend
npm install
\`\`\`

### 4. Start MongoDB
Ensure MongoDB is running locally or update MONGODB_URI in backend/.env

### 5. Run the Application

**Terminal 1 - Backend:**
\`\`\`bash
cd backend
npm run dev
# Server runs on http://localhost:5000
\`\`\`

**Terminal 2 - Frontend:**
\`\`\`bash
cd frontend
npm run dev
# App runs on http://localhost:3000
\`\`\`

## 👤 Default Users

After first registration, you can create users with different roles:

- **Admin**: Full access to all features
- **Analyst**: Can upload, reconcile, and resolve
- **Viewer**: Read-only access

## 📦 Sample Data

Sample CSV files are provided in `backend/sample-data/`:
- `system-records.csv`: System records for reconciliation
- `upload-sample.csv`: Sample transactions to upload
- `upload-with-duplicates.csv`: Sample with duplicate transactions

## 🔧 Configuration

### Reconciliation Rules (`backend/config/reconciliationRules.js`)

The reconciliation logic is configurable:

- **Exact Match**: Transaction ID + Amount match exactly
- **Partial Match**: Reference Number matches with ±2% amount variance
- **Duplicate**: Same Transaction ID appears multiple times

You can adjust these rules without changing code:
\`\`\`javascript
partialMatch: {
  enabled: true,
  fields: ['referenceNumber'],
  amountVariance: 0.02, // Change to 0.05 for ±5%
  weight: 75
}
\`\`\`

## 🎨 Key Design Decisions

### 1. Idempotency
- Files are hashed on upload
- Same file from same user won't be reprocessed
- Returns existing results immediately

### 2. Async Processing
- File uploads return immediately
- Processing happens in background
- Frontend polls for status updates
- No blocking operations

### 3. Audit Trail Immutability
- Audit logs cannot be updated or deleted
- Mongoose pre-hooks prevent modifications
- Complete history preserved

### 4. Role-Based Access
- Enforced at both frontend and backend
- Route-level protection
- API endpoint authorization

### 5. Column Mapping Flexibility
- Upload any CSV/Excel structure
- Map columns to required fields
- Support for additional custom fields

## 📊 API Documentation

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `GET /api/auth/users` - Get all users (Admin)
- `PUT /api/auth/users/role` - Update user role (Admin)

### Upload
- `POST /api/upload/file` - Upload file (Analyst/Admin)
- `POST /api/upload/mapping` - Set column mapping (Analyst/Admin)
- `GET /api/upload/job/:id` - Get upload job status
- `GET /api/upload/jobs` - Get all upload jobs

### Reconciliation
- `GET /api/reconciliation/results` - Get reconciliation results
- `GET /api/reconciliation/result/:id` - Get single result
- `POST /api/reconciliation/resolve` - Manual resolution (Analyst/Admin)
- `PUT /api/reconciliation/record` - Update record (Analyst/Admin)
- `POST /api/reconciliation/re-reconcile/:id` - Re-run reconciliation (Admin)

### Dashboard
- `GET /api/dashboard/summary` - Get dashboard summary
- `GET /api/dashboard/trends` - Get reconciliation trends
- `GET /api/dashboard/statistics` - Get system statistics (Admin)

### Audit
- `GET /api/audit/logs` - Get audit logs (Admin)
- `GET /api/audit/timeline/:type/:id` - Get entity timeline
- `GET /api/audit/statistics` - Get audit statistics (Admin)

## 🔍 Trade-offs & Limitations

### Trade-offs
1. **In-Memory Processing**: Files processed in Node.js memory
   - **Pro**: Simple implementation, no external queue needed
   - **Con**: Memory intensive for very large files
   - **Alternative**: Could use Bull + Redis for distributed processing

2. **Polling for Status**: Frontend polls for upload status
   - **Pro**: Simple, works everywhere
   - **Con**: Slight delay, unnecessary requests
   - **Alternative**: WebSockets for real-time updates

3. **File Storage**: Files stored on local filesystem
   - **Pro**: Simple, no cloud dependencies
   - **Con**: Not scalable across servers
   - **Alternative**: AWS S3 or similar cloud storage

### Limitations
1. **Max File Size**: 50MB default (configurable)
2. **Concurrent Uploads**: Limited by server memory
3. **Reconciliation Speed**: ~1000 records/second (depends on rules complexity)
4. **Search**: Basic filtering (could add Elasticsearch for advanced search)

### Future Enhancements
- Real-time notifications via WebSockets
- Export reconciliation results to Excel
- Scheduled reconciliation jobs
- Machine learning for match suggestions
- Multi-tenancy support
- Advanced reporting and analytics

## 🧪 Testing

### Sample Workflow

1. **Register/Login** as Admin
2. **Upload System Records** (from sample-data/system-records.csv)
3. **Upload Transaction File** (from sample-data/upload-sample.csv)
4. **Map Columns** to required fields
5. **Monitor Processing** in real-time
6. **View Dashboard** with reconciliation metrics
7. **Review Results** in Reconciliation view
8. **Manual Resolution** for mismatches
9. **Check Audit Timeline** for complete history

### Test Scenarios

1. **Exact Match**: Upload file with matching transactions
2. **Partial Match**: Upload with slight amount variations
3. **Duplicates**: Upload file with duplicate transaction IDs
4. **Idempotency**: Upload same file twice
5. **Manual Resolution**: Resolve unmatched records manually

## 📝 Notes

### Performance Considerations
- Database indexes on Transaction ID and Reference Number
- Batch inserts for large uploads
- Pagination for API responses
- Lazy loading on frontend

### Security Features
- JWT authentication with expiry
- Password hashing with bcrypt
- Role-based route protection
- Input validation
- CORS configuration
- Helmet for security headers

### Code Quality
- Consistent error handling
- Clean separation of concerns
- RESTful API design
- Responsive UI design
- Reusable components

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check MONGODB_URI in .env
- Verify network connectivity

### File Upload Fails
- Check file size (max 50MB)
- Verify file format (CSV/Excel only)
- Ensure proper permissions on uploads directory

### Processing Stuck
- Check backend console for errors
- Verify MongoDB is responsive
- Check file format and data validity

## 📄 License

This project is created for educational/assignment purposes.

## 🤝 Support

For issues or questions, please check the code comments or create an issue in the repository.

---

**Built with ❤️ using MERN Stack**
