# API Documentation

## Base URL
- Development: `http://localhost:5000/api`
- Production: `https://api.easyreminder.surbhi.net/api`

## Authentication
All endpoints (except `/auth/azure-callback`) require a JWT token in the `Authorization` header:
```
Authorization: Bearer <token>
```

## Response Format
All responses are JSON. Errors include a message:
```json
{
  "error": "Error description"
}
```

---

## Authentication Endpoints

### 1. Azure Callback
**Endpoint**: `POST /auth/azure-callback`  
**Authentication**: None (public)  
**Description**: Handles Azure AD authentication callback

**Request Body**:
```json
{
  "id_token": "string",
  "email": "user@example.com",
  "name": "User Name",
  "oid": "azure-object-id"
}
```

**Response** (201):
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "1",
    "email": "user@example.com",
    "name": "User Name"
  }
}
```

**Error** (500):
```json
{
  "error": "Authentication failed"
}
```

---

### 2. Get Current User
**Endpoint**: `GET /auth/me`  
**Authentication**: Required  
**Description**: Fetch authenticated user details

**Response** (200):
```json
{
  "id": "1",
  "email": "user@example.com",
  "name": "User Name"
}
```

**Error** (401):
```json
{
  "error": "Unauthorized"
}
```

---

## Product Endpoints

### 1. List Products
**Endpoint**: `GET /products`  
**Authentication**: Required  
**Description**: Fetch all products for authenticated user

**Query Parameters**:
- `filter` (optional): `active`, `expiring-soon`, `expired`
- `search` (optional): Search by product name or vendor

**Example**: `GET /products?filter=expiring-soon&search=antivirus`

**Response** (200):
```json
[
  {
    "id": 1,
    "user_id": 1,
    "name": "Norton Antivirus 2024",
    "vendor": "Symantec",
    "purchase_date": "2023-01-15",
    "expiry_date": "2024-12-31",
    "price": 2999.00,
    "notes": "Annual subscription",
    "created_at": "2023-01-15T10:30:00Z",
    "updated_at": "2023-01-15T10:30:00Z"
  }
]
```

**Error** (401):
```json
{
  "error": "Unauthorized"
}
```

---

### 2. Get Product Details
**Endpoint**: `GET /products/:id`  
**Authentication**: Required  
**Description**: Fetch detailed information for a specific product

**Path Parameters**:
- `id` (required): Product ID

**Response** (200):
```json
{
  "id": 1,
  "user_id": 1,
  "name": "Norton Antivirus 2024",
  "vendor": "Symantec",
  "purchase_date": "2023-01-15",
  "expiry_date": "2024-12-31",
  "price": 2999.00,
  "notes": "Annual subscription",
  "notification_emails": ["admin@company.com", "it@company.com"],
  "created_at": "2023-01-15T10:30:00Z",
  "updated_at": "2023-01-15T10:30:00Z"
}
```

**Error** (404):
```json
{
  "error": "Product not found"
}
```

---

### 3. Create Product
**Endpoint**: `POST /products`  
**Authentication**: Required  
**Description**: Create a new product

**Request Body**:
```json
{
  "name": "Microsoft Office 365",
  "vendor": "Microsoft",
  "purchase_date": "2023-06-01",
  "expiry_date": "2025-06-01",
  "price": 5999.00,
  "notes": "Yearly subscription",
  "notification_emails": ["admin@company.com"]
}
```

**Response** (201):
```json
{
  "id": 2,
  "message": "Product created successfully"
}
```

**Error** (400):
```json
{
  "error": "Name and expiry date are required"
}
```

---

### 4. Update Product
**Endpoint**: `PUT /products/:id`  
**Authentication**: Required  
**Description**: Update product details

**Path Parameters**:
- `id` (required): Product ID

**Request Body**:
```json
{
  "name": "Microsoft Office 365",
  "vendor": "Microsoft",
  "purchase_date": "2023-06-01",
  "expiry_date": "2025-06-01",
  "price": 5999.00,
  "notes": "Yearly subscription",
  "notification_emails": ["admin@company.com", "finance@company.com"]
}
```

**Response** (200):
```json
{
  "message": "Product updated successfully"
}
```

**Error** (404):
```json
{
  "error": "Product not found"
}
```

---

### 5. Delete Product
**Endpoint**: `DELETE /products/:id`  
**Authentication**: Required  
**Description**: Delete a product

**Path Parameters**:
- `id` (required): Product ID

**Response** (200):
```json
{
  "message": "Product deleted successfully"
}
```

**Error** (404):
```json
{
  "error": "Product not found"
}
```

---

### 6. Dashboard Statistics
**Endpoint**: `GET /products/dashboard-stats`  
**Authentication**: Required  
**Description**: Get summary statistics for dashboard

**Response** (200):
```json
{
  "totalProducts": 15,
  "expiringProducts": 3,
  "expiredProducts": 1,
  "activeNotifications": 5
}
```

**Error** (401):
```json
{
  "error": "Unauthorized"
}
```

---

## Error Codes

| Code | Meaning | Description |
|------|---------|-------------|
| 200 | OK | Successful GET/PUT request |
| 201 | Created | Successful POST request |
| 400 | Bad Request | Invalid request parameters |
| 401 | Unauthorized | Missing or invalid authentication token |
| 404 | Not Found | Resource not found |
| 500 | Internal Error | Server error |

---

## Rate Limiting
Currently not implemented. To be added in future versions.

## CORS
- Allowed Origins: `http://localhost:3000` (dev), `https://easyreminder.surbhi.net` (prod)
- Allowed Methods: GET, POST, PUT, DELETE, OPTIONS
- Allowed Headers: Content-Type, Authorization

## Pagination
Currently not implemented. Consider adding for large datasets in future versions.

---

## Example Usage with cURL

### Authenticate
```bash
curl -X POST http://localhost:5000/api/auth/azure-callback \
  -H "Content-Type: application/json" \
  -d '{
    "id_token": "...",
    "email": "user@example.com",
    "name": "User Name",
    "oid": "..."
  }'
```

### Get Products
```bash
curl -X GET "http://localhost:5000/api/products?filter=active" \
  -H "Authorization: Bearer <token>"
```

### Create Product
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "name": "Norton Antivirus",
    "vendor": "Symantec",
    "expiry_date": "2024-12-31",
    "notification_emails": ["admin@company.com"]
  }'
```

---

For questions or issues, please refer to the main README.md
