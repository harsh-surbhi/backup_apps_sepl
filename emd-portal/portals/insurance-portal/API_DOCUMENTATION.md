# API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require authentication via JWT token in the `Authorization` header:
```
Authorization: Bearer <your_jwt_token>
```

## Authentication

### POST /auth/login
Login with email and password.

**Request:**
```json
{
  "email": "john.smith@email.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "john.smith@email.com",
    "firstName": "John",
    "lastName": "Smith",
    "role": "admin",
    "familyGroupId": 1
  }
}
```

### GET /auth/me
Get current authenticated user information.

**Headers:** Requires authentication

**Response:**
```json
{
  "id": 1,
  "email": "john.smith@email.com",
  "firstName": "John",
  "lastName": "Smith",
  "phone": "555-0101",
  "role": "admin",
  "familyGroupId": 1,
  "familyName": "Smith Family",
  "isActive": true
}
```

## Users

### GET /users
Get all family members. **Admin only**

**Headers:** Requires authentication

**Response:**
```json
[
  {
    "id": 1,
    "email": "john.smith@email.com",
    "first_name": "John",
    "last_name": "Smith",
    "phone": "555-0101",
    "is_active": true,
    "role_name": "admin",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET /users/:id
Get single user by ID.

**Headers:** Requires authentication  
**Access:** Admin can view any user, regular users can only view themselves

**Response:**
```json
{
  "id": 1,
  "email": "john.smith@email.com",
  "first_name": "John",
  "last_name": "Smith",
  "phone": "555-0101",
  "is_active": true,
  "role_name": "admin",
  "family_group_id": 1,
  "created_at": "2024-01-01T00:00:00.000Z"
}
```

### POST /users
Create new family member. **Admin only**

**Headers:** Requires authentication

**Request:**
```json
{
  "email": "new.user@email.com",
  "password": "password123",
  "firstName": "New",
  "lastName": "User",
  "phone": "555-0199",
  "roleId": 2
}
```

**Response:**
```json
{
  "message": "User created successfully",
  "userId": 5
}
```

### PUT /users/:id
Update user information.

**Headers:** Requires authentication  
**Access:** Admin can update any user, regular users can only update themselves (except isActive)

**Request:**
```json
{
  "firstName": "Updated",
  "lastName": "Name",
  "phone": "555-9999",
  "isActive": true
}
```

**Response:**
```json
{
  "message": "User updated successfully"
}
```

### DELETE /users/:id
Deactivate user account. **Admin only**

**Headers:** Requires authentication

**Response:**
```json
{
  "message": "User deactivated successfully"
}
```

## Policies

### GET /policies
Get all policies. Admin sees all family policies, users see only their own.

**Headers:** Requires authentication

**Response:**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "insurer_id": 1,
    "policy_type": "Life",
    "policy_number": "LIFE-2024-001",
    "sum_insured": "1000000.00",
    "premium_amount": "5000.00",
    "premium_frequency": "yearly",
    "start_date": "2024-01-01",
    "expiry_date": "2034-01-01",
    "insurer_name": "Life Insurance Corp",
    "first_name": "John",
    "last_name": "Smith",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET /policies/:id
Get single policy by ID.

**Headers:** Requires authentication  
**Access:** Admin can view any policy, users can only view their own

**Response:** Same structure as single policy object above

### POST /policies
Create new policy.

**Headers:** Requires authentication

**Request:**
```json
{
  "userId": 1,
  "insurerId": 1,
  "policyType": "Health",
  "policyNumber": "HEALTH-2024-999",
  "sumInsured": 500000,
  "premiumAmount": 1500,
  "premiumFrequency": "yearly",
  "startDate": "2024-01-01",
  "expiryDate": "2025-01-01"
}
```

**Response:**
```json
{
  "message": "Policy created successfully",
  "policyId": 11
}
```

### PUT /policies/:id
Update existing policy.

**Headers:** Requires authentication  
**Access:** Admin can update any policy, users can only update their own

**Request:**
```json
{
  "sumInsured": 600000,
  "premiumAmount": 1800,
  "expiryDate": "2025-06-01"
}
```

**Response:**
```json
{
  "message": "Policy updated successfully"
}
```

### DELETE /policies/:id
Delete policy.

**Headers:** Requires authentication  
**Access:** Admin can delete any policy, users can only delete their own

**Response:**
```json
{
  "message": "Policy deleted successfully"
}
```

## Analytics

### GET /analytics/dashboard
Get dashboard analytics. Admin sees family-wide data, users see only their own.

**Headers:** Requires authentication

**Response:**
```json
{
  "totalPolicies": 10,
  "totalCoverage": 4535000,
  "totalAnnualPremium": 18700,
  "policyDistribution": [
    {
      "policy_type": "Life",
      "count": 2,
      "total_coverage": "1500000.00"
    },
    {
      "policy_type": "Health",
      "count": 4,
      "total_coverage": "1700000.00"
    }
  ],
  "upcomingRenewals": [
    {
      "id": 2,
      "policy_type": "Health",
      "policy_number": "HEALTH-2024-001",
      "expiry_date": "2025-01-15",
      "insurer_name": "Health Plus Insurance",
      "first_name": "John",
      "last_name": "Smith"
    }
  ]
}
```

### GET /analytics/trends
Get policy trends over last 12 months. **Admin only**

**Headers:** Requires authentication

**Response:**
```json
[
  {
    "month": "2024-01",
    "policies_added": 5,
    "total_coverage_added": "2500000.00"
  },
  {
    "month": "2024-02",
    "policies_added": 3,
    "total_coverage_added": "1235000.00"
  }
]
```

## Insurers

### GET /insurers
Get all insurers.

**Headers:** Requires authentication

**Response:**
```json
[
  {
    "id": 1,
    "name": "Life Insurance Corp",
    "website": "https://www.lifeinsurance.com",
    "phone": "1-800-123-4567",
    "email": "support@lifeinsurance.com",
    "created_at": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET /insurers/:id
Get single insurer by ID.

**Headers:** Requires authentication

**Response:** Same structure as single insurer object above

### POST /insurers
Create new insurer. **Admin only**

**Headers:** Requires authentication

**Request:**
```json
{
  "name": "New Insurance Co",
  "website": "https://www.newinsurance.com",
  "phone": "1-800-999-9999",
  "email": "info@newinsurance.com"
}
```

**Response:**
```json
{
  "message": "Insurer created successfully",
  "insurerId": 6
}
```

### PUT /insurers/:id
Update insurer. **Admin only**

**Headers:** Requires authentication

**Request:**
```json
{
  "name": "Updated Insurance Co",
  "phone": "1-800-888-8888"
}
```

**Response:**
```json
{
  "message": "Insurer updated successfully"
}
```

### DELETE /insurers/:id
Delete insurer. **Admin only**  
Cannot delete if insurer has associated policies.

**Headers:** Requires authentication

**Response:**
```json
{
  "message": "Insurer deleted successfully"
}
```

## Error Responses

All endpoints may return these error responses:

**401 Unauthorized:**
```json
{
  "error": "No authentication token, access denied"
}
```

**403 Forbidden:**
```json
{
  "error": "Access denied. Insufficient permissions."
}
```

**404 Not Found:**
```json
{
  "error": "Resource not found"
}
```

**400 Bad Request:**
```json
{
  "error": "Validation error message"
}
```

**500 Server Error:**
```json
{
  "error": "Server error"
}
```

## Rate Limiting

Currently no rate limiting is implemented. Consider implementing in production.

## Data Formats

- **Dates**: ISO 8601 format (YYYY-MM-DD)
- **Currency**: Decimal numbers (e.g., "1000000.00")
- **Premium Frequency**: "monthly", "quarterly", or "yearly"
- **Policy Types**: "Life", "Health", "Motor", "Home", "Term"

## Testing the API

You can test the API using:

1. **Postman** or **Insomnia** for manual testing
2. **cURL** commands:

```bash
# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john.smith@email.com","password":"password123"}'

# Get policies (with token)
curl http://localhost:5000/api/policies \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

3. The frontend application itself
