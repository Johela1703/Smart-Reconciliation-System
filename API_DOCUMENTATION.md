# Smart Reconciliation & Audit System - API Documentation

## Base URL
\`\`\`
http://localhost:5000/api
\`\`\`

## Authentication
All protected endpoints require a JWT token in the Authorization header:
\`\`\`
Authorization: Bearer <token>
\`\`\`

---

## Authentication Endpoints

### Register User
\`\`\`http
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "role": "analyst"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65f1234567890abcdef12345",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "analyst"
  }
}
\`\`\`

### Login
\`\`\`http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "65f1234567890abcdef12345",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "analyst"
  }
}
\`\`\`

### Get Current User
\`\`\`http
GET /auth/me
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "user": {
    "id": "65f1234567890abcdef12345",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "analyst",
    "lastLogin": "2024-02-09T10:30:00.000Z"
  }
}
\`\`\`

---

## Upload Endpoints

### Upload File
\`\`\`http
POST /upload/file
Authorization: Bearer <token>
Content-Type: multipart/form-data

file: <csv or excel file>
\`\`\`

**Roles:** admin, analyst

**Response:**
\`\`\`json
{
  "success": true,
  "message": "File uploaded successfully",
  "uploadJob": {
    "_id": "65f1234567890abcdef12345",
    "fileName": "transactions.csv",
    "status": "PENDING",
    "totalRecords": 100
  },
  "preview": {
    "columns": ["Transaction ID", "Amount", "Reference Number", "Date"],
    "rows": [...],
    "totalRows": 100
  }
}
\`\`\`

### Set Column Mapping
\`\`\`http
POST /upload/mapping
Authorization: Bearer <token>
Content-Type: application/json

{
  "uploadJobId": "65f1234567890abcdef12345",
  "columnMapping": {
    "Transaction ID": "transactionId",
    "Amount": "amount",
    "Reference Number": "referenceNumber",
    "Date": "date"
  }
}
\`\`\`

**Roles:** admin, analyst

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Processing started",
  "uploadJob": {
    "_id": "65f1234567890abcdef12345",
    "status": "PROCESSING",
    "processingStartedAt": "2024-02-09T10:35:00.000Z"
  }
}
\`\`\`

### Get Upload Job Status
\`\`\`http
GET /upload/job/:id
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "uploadJob": {
    "_id": "65f1234567890abcdef12345",
    "fileName": "transactions.csv",
    "status": "COMPLETED",
    "totalRecords": 100,
    "processedRecords": 100,
    "matchedRecords": 75,
    "unmatchedRecords": 20,
    "partiallyMatchedRecords": 3,
    "duplicateRecords": 2,
    "uploadedBy": {
      "name": "John Doe",
      "email": "john@example.com"
    }
  }
}
\`\`\`

### Get All Upload Jobs
\`\`\`http
GET /upload/jobs?status=COMPLETED&page=1&limit=10
Authorization: Bearer <token>
\`\`\`

**Query Parameters:**
- `status` (optional): PENDING, PROCESSING, COMPLETED, FAILED
- `startDate` (optional): ISO date string
- `endDate` (optional): ISO date string
- `page` (optional): default 1
- `limit` (optional): default 10

**Response:**
\`\`\`json
{
  "success": true,
  "count": 10,
  "total": 45,
  "page": 1,
  "pages": 5,
  "uploadJobs": [...]
}
\`\`\`

---

## Reconciliation Endpoints

### Get Reconciliation Results
\`\`\`http
GET /reconciliation/results?uploadJobId=<id>&status=MATCHED&page=1&limit=50
Authorization: Bearer <token>
\`\`\`

**Query Parameters:**
- `uploadJobId` (optional)
- `status` (optional): MATCHED, PARTIALLY_MATCHED, NOT_MATCHED, DUPLICATE
- `page` (optional): default 1
- `limit` (optional): default 50

**Response:**
\`\`\`json
{
  "success": true,
  "count": 50,
  "total": 100,
  "page": 1,
  "pages": 2,
  "results": [
    {
      "_id": "65f1234567890abcdef12345",
      "status": "MATCHED",
      "matchScore": 100,
      "uploadedRecordId": {
        "transactionId": "TXN001",
        "amount": 1500.00,
        "referenceNumber": "REF2024001"
      },
      "systemRecordId": {
        "transactionId": "TXN001",
        "amount": 1500.00,
        "referenceNumber": "REF2024001"
      }
    }
  ]
}
\`\`\`

### Get Single Reconciliation Result
\`\`\`http
GET /reconciliation/result/:id
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "result": {
    "_id": "65f1234567890abcdef12345",
    "status": "PARTIALLY_MATCHED",
    "matchScore": 75,
    "mismatchedFields": [
      {
        "field": "amount",
        "systemValue": 1500.00,
        "uploadedValue": 1520.00,
        "variance": "1.33%"
      }
    ],
    "uploadedRecordId": {...},
    "systemRecordId": {...},
    "manuallyResolved": false
  }
}
\`\`\`

### Manual Resolution
\`\`\`http
POST /reconciliation/resolve
Authorization: Bearer <token>
Content-Type: application/json

{
  "resultId": "65f1234567890abcdef12345",
  "systemRecordId": "65f9876543210fedcba98765",
  "notes": "Amount variance approved by supervisor"
}
\`\`\`

**Roles:** admin, analyst

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Reconciliation result resolved manually",
  "result": {
    "_id": "65f1234567890abcdef12345",
    "status": "MATCHED",
    "manuallyResolved": true,
    "resolvedBy": "65f1234567890abcdef12345",
    "resolvedAt": "2024-02-09T10:45:00.000Z",
    "resolutionNotes": "Amount variance approved by supervisor"
  }
}
\`\`\`

### Update Record
\`\`\`http
PUT /reconciliation/record
Authorization: Bearer <token>
Content-Type: application/json

{
  "recordId": "65f1234567890abcdef12345",
  "updates": {
    "amount": 1500.00,
    "referenceNumber": "REF2024001-UPDATED"
  }
}
\`\`\`

**Roles:** admin, analyst

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Record updated successfully",
  "record": {...}
}
\`\`\`

### Re-Reconcile
\`\`\`http
POST /reconciliation/re-reconcile/:uploadJobId
Authorization: Bearer <token>
\`\`\`

**Roles:** admin

**Response:**
\`\`\`json
{
  "success": true,
  "message": "Re-reconciliation started"
}
\`\`\`

---

## Dashboard Endpoints

### Get Dashboard Summary
\`\`\`http
GET /dashboard/summary?startDate=2024-01-01&endDate=2024-02-09
Authorization: Bearer <token>
\`\`\`

**Query Parameters:**
- `startDate` (optional)
- `endDate` (optional)
- `uploadedBy` (optional)
- `status` (optional)

**Response:**
\`\`\`json
{
  "success": true,
  "summary": {
    "totalRecordsUploaded": 10000,
    "matchedRecords": 7500,
    "unmatchedRecords": 2000,
    "partiallyMatchedRecords": 300,
    "duplicateRecords": 200,
    "accuracyPercentage": 75.0,
    "totalUploads": 25
  },
  "charts": {
    "statusDistribution": [...],
    "reconciliationDistribution": [...]
  },
  "recentUploads": [...],
  "topUploaders": [...]
}
\`\`\`

### Get Reconciliation Trends
\`\`\`http
GET /dashboard/trends?period=30d
Authorization: Bearer <token>
\`\`\`

**Query Parameters:**
- `period`: 7d, 30d, 90d

**Response:**
\`\`\`json
{
  "success": true,
  "period": "30d",
  "trends": [
    {
      "_id": "2024-02-01",
      "uploads": 5,
      "totalRecords": 500,
      "matched": 400,
      "unmatched": 80,
      "partiallyMatched": 15,
      "duplicate": 5
    }
  ]
}
\`\`\`

### Get System Statistics
\`\`\`http
GET /dashboard/statistics
Authorization: Bearer <token>
\`\`\`

**Roles:** admin

**Response:**
\`\`\`json
{
  "success": true,
  "statistics": {
    "users": {
      "total": 50,
      "active": 45,
      "byRole": [
        { "_id": "admin", "count": 5 },
        { "_id": "analyst", "count": 20 },
        { "_id": "viewer", "count": 25 }
      ]
    },
    "data": {
      "uploadJobs": 100,
      "records": 50000,
      "reconciliations": 45000
    }
  }
}
\`\`\`

---

## Audit Endpoints

### Get Audit Logs
\`\`\`http
GET /audit/logs?action=UPDATE&entityType=Record&page=1&limit=50
Authorization: Bearer <token>
\`\`\`

**Roles:** admin

**Query Parameters:**
- `entityType` (optional): Record, ReconciliationResult, UploadJob, User
- `entityId` (optional)
- `action` (optional): CREATE, UPDATE, DELETE, RECONCILE, RESOLVE, UPLOAD
- `performedBy` (optional)
- `startDate` (optional)
- `endDate` (optional)
- `page` (optional)
- `limit` (optional)

**Response:**
\`\`\`json
{
  "success": true,
  "count": 50,
  "total": 500,
  "page": 1,
  "pages": 10,
  "auditLogs": [
    {
      "_id": "65f1234567890abcdef12345",
      "entityType": "Record",
      "entityId": "65f9876543210fedcba98765",
      "action": "UPDATE",
      "performedBy": {
        "name": "John Doe",
        "email": "john@example.com"
      },
      "changes": [
        {
          "field": "amount",
          "oldValue": 1500.00,
          "newValue": 1520.00
        }
      ],
      "source": "WEB",
      "createdAt": "2024-02-09T10:50:00.000Z"
    }
  ]
}
\`\`\`

### Get Audit Timeline
\`\`\`http
GET /audit/timeline/:entityType/:entityId
Authorization: Bearer <token>
\`\`\`

**Example:**
\`\`\`http
GET /audit/timeline/ReconciliationResult/65f1234567890abcdef12345
Authorization: Bearer <token>
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "count": 3,
  "timeline": [
    {
      "_id": "65f1234567890abcdef11111",
      "action": "CREATE",
      "performedBy": { "name": "System" },
      "createdAt": "2024-02-09T10:00:00.000Z"
    },
    {
      "_id": "65f1234567890abcdef22222",
      "action": "RESOLVE",
      "performedBy": { "name": "John Doe" },
      "notes": "Approved by supervisor",
      "createdAt": "2024-02-09T10:45:00.000Z"
    }
  ]
}
\`\`\`

### Get Audit Statistics
\`\`\`http
GET /audit/statistics?startDate=2024-01-01&endDate=2024-02-09
Authorization: Bearer <token>
\`\`\`

**Roles:** admin

**Response:**
\`\`\`json
{
  "success": true,
  "statistics": {
    "total": 5000,
    "byAction": [
      { "action": "CREATE", "count": 2000 },
      { "action": "UPDATE", "count": 1500 },
      { "action": "RESOLVE", "count": 1000 }
    ],
    "byUser": [
      {
        "userId": "65f1234567890abcdef12345",
        "userName": "John Doe",
        "count": 500
      }
    ],
    "byEntityType": [
      { "entityType": "Record", "count": 2500 },
      { "entityType": "ReconciliationResult", "count": 1500 }
    ]
  }
}
\`\`\`

---

## Error Responses

All endpoints may return error responses in the following format:

\`\`\`json
{
  "success": false,
  "message": "Error description"
}
\`\`\`

### Common Error Codes

- **400 Bad Request**: Invalid input data
- **401 Unauthorized**: Missing or invalid authentication token
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Resource not found
- **500 Internal Server Error**: Server error

---

## Rate Limiting

- Rate limiting is applied to prevent abuse
- Default: 100 requests per 15 minutes per IP

---

## File Upload Limits

- **Max File Size**: 50MB (configurable)
- **Allowed Formats**: CSV, XLSX, XLS
- **Max Records**: 50,000 rows recommended

---

## Testing with Postman/Insomnia

1. Import the collection (if provided)
2. Set environment variable `BASE_URL` to `http://localhost:5000/api`
3. After login, set `TOKEN` variable with the received JWT token
4. Use `{{BASE_URL}}` and `{{TOKEN}}` in requests

---

## WebSocket Support (Future)

Currently not implemented. Frontend uses polling for real-time updates.
