# AI Coding Instructions: Family Insurance Management Portal

## Project Overview

Full-stack family insurance management system with role-based access control. Admin (Head of Family) manages all members and policies; regular users manage only their own policies. React + Vite frontend, Express.js backend, MySQL database.

**Key Scope**: India-focused insurance portal (INR currency, phone validation for IN/US/UK/CA/AU/SG, Indian date formats). Universal policy flow using a single `insurance_policies` table (Life Insurance only).

## Architecture & Design Patterns

### Backend Architecture (Express.js)
- **Pattern**: Controller-Service-Router with middleware layers
- **Auth Flow**: JWT tokens → `auth.middleware.js` verifies (sets `req.user`) → `role.middleware.js` checks permissions
- **Data Isolation**: Controllers enforce `family_group_id` filtering via JOIN; regular users only access own records via `user_id`
- **Database**: MySQL with `mysql2` promise-based queries; connection pool in `config/database.js`
- **Logging**: Extensive console.log debugging in controllers (search for `[Policy API]`, `[Motor API]`) - keep for troubleshooting

### Motor Insurance
Removed. The application now supports a single universal flow for policies and retains only Life Insurance data, enforced at the schema and API layers.

### Frontend Architecture (React + Vite)
- **State Management**: React Context API for auth (`AuthContext.jsx`), component state for UI
- **Routing**: React Router v6 with `ProtectedRoute` wrapper for auth + role checks
- **API Calls**: Centralized axios instance in `services/api.js` with interceptors for JWT tokens
- **Components**: Shared layout (`Layout.jsx`, `Sidebar.jsx`), page-specific components in `pages/`

### Critical Security Pattern
**Always enforce data isolation at the database query level**:
```javascript
// Admin sees all family data
const whereClause = isAdmin ? 'u.family_group_id = ?' : 'p.user_id = ?';
const whereValue = isAdmin ? familyGroupId : userId;
```

Users must NEVER see data from other families or (for non-admins) other family members.

## Key Developer Workflows

### Running the Application
```bash
# Terminal 1 - Backend
cd backend
npm run dev  # Runs on :5000 with nodemon

# Terminal 2 - Frontend  
cd frontend
npm run dev  # Runs on :3000 with Vite HMR

# Terminal 3 - Database (if needed)
mysql -u root -p family_insurance_db
```

### Database Schema Modifications
1. Update `database/schema.sql` with new columns/tables
2. Re-import: `mysql -u root -p family_insurance_db < database/schema.sql`
3. Update corresponding controller queries
4. Update frontend TypeScript interfaces if using

### Adding New API Endpoints
1. **Controller**: Create method in `backend/controllers/[name].controller.js`
2. **Route**: Add to `backend/routes/[name].routes.js` with middleware
3. **Service**: Add frontend service method in `src/services/[name].service.js`
4. **Call**: Use service in React component with try/catch

Example pattern:
```javascript
// Backend controller
async getCustomData(req, res) {
  try {
    const familyGroupId = req.user.familyGroupId;
    const [results] = await db.query(
      'SELECT * FROM table WHERE family_group_id = ?',
      [familyGroupId]
    );
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
}

// Frontend service
async getCustomData() {
  const response = await apiClient.get('/custom/data');
  return response.data;
}
```

## Project-Specific Conventions

### Backend
- **Controllers**: Instance classes with methods (e.g., `class UserController { async getAllUsers(req, res) {} }`)
- **Export pattern**: `module.exports = new UserController();` (singleton instance)
- **Error responses**: Always `res.status(code).json({ error: 'message' })`
- **Success responses**: `res.json(data)` or `res.json({ message: '...', id: insertId })`
- **Auth data**: Access via `req.user` (set by auth middleware): `{ id, email, role, familyGroupId }`
- **India-centric formatting**: Use `formatCurrency()` from `frontend/src/utils/helpers.js` (formats as INR with no decimals)
- **Phone validation**: Use `validatePhoneNumber(countryCode, phoneNumber)` from helpers - supports IN, US, UK, CA, AU, SG

### Frontend
- **Component files**: PascalCase (e.g., `Dashboard.jsx`, `StatsCard.jsx`)
- **Service files**: camelCase with `.service.js` suffix
- **Styling**: Tailwind utility classes + custom components in `index.css` (`card`, `btn`, `input`)
- **Icons**: React Icons (`react-icons/fa`) - import as needed
- **Currency formatting**: Use `formatCurrency()` from `utils/helpers.js` (INR, no decimals)
- **Date formatting**: Use `formatDate()` from `utils/helpers.js` 
- **Expiry status**: Use `getExpiryStatus()` and `getDaysUntilExpiry()` helpers to classify policy states

### Database Queries
- **Always use parameterized queries**: `db.query('SELECT * FROM users WHERE id = ?', [id])`
- **Promise syntax**: `const [rows] = await db.query(...)` - first element is results array
- **Joins**: Explicitly join `family_groups` to enforce family boundaries

## Common Pitfalls & Solutions

### ❌ Don't: Check role in frontend only
```javascript
// Frontend check alone is insufficient
if (user.role === 'admin') { showAdminData(); }
```

### ✅ Do: Enforce role in backend middleware + controller
```javascript
// Route: roleMiddleware('admin') blocks non-admins
// Controller: Still verify user.role === 'admin' in sensitive operations
```

### ❌ Don't: Return unfiltered data to non-admin users
```javascript
const [policies] = await db.query('SELECT * FROM insurance_policies');
```

### ✅ Do: Filter by user or family_group_id
```javascript
const query = isAdmin 
  ? 'WHERE u.family_group_id = ?' 
  : 'WHERE p.user_id = ?';
```

### ❌ Don't: Calculate annual premium on frontend only
```javascript
// Inconsistent calculation across components
const annual = premium * 12; 
```

### ✅ Do: Use helper function
```javascript
import { calculateAnnualPremium } from '../utils/helpers';
const annual = calculateAnnualPremium(amount, frequency);
```

## Integration Points

### Frontend → Backend API
- **Base URL**: Configured in `services/api.js` as `http://localhost:5000/api`
- **Auth token**: Automatically added via axios interceptor from localStorage
- **Error handling**: 401 responses auto-logout and redirect to `/login`

### Backend → Database
- **Connection pool**: Shared instance from `config/database.js`
- **No ORM**: Direct SQL queries with mysql2 promises
- **Transactions**: Not currently used but available via `db.beginTransaction()`

### Chart.js Integration
- Register required Chart.js components in component file:
  ```javascript
  import { Chart as ChartJS, ArcElement, CategoryScale, ... } from 'chart.js';
  ChartJS.register(ArcElement, CategoryScale, ...);
  ```
- Use `<Pie>`, `<Bar>` from `react-chartjs-2` with data object format

## Testing & Debugging

### Backend Debugging
```bash
# Check server logs in terminal - look for detailed debug output:
# [Policy API] debug lines in policy.controller.js show req.user structure, query details
Removed Motor API. Use `[Policy API]` logs for debugging.

# Test endpoints with token from browser localStorage:
curl -H "Authorization: Bearer TOKEN" http://localhost:5000/api/policies

# Common issues:
# - role type mismatch: check req.user.role is 'admin' (string), not 1 or true
# - familyGroupId undefined: verify auth middleware properly sets req.user from JWT payload
# - Empty results for admin: verify JOIN with family_group_id filter is correct
```

### Frontend Debugging
```bash
# Check browser console (F12) for:
# - API call errors (axios interceptor logs)
# - React errors and warnings
# - Network tab for request/response inspection

# Inspect React Context state:
# Add console.log in AuthContext or components
```

### Database Debugging
```sql
-- Check data directly
SELECT * FROM users WHERE family_group_id = 1;
SELECT * FROM insurance_policies WHERE user_id = 2;

-- Check views
SELECT * FROM v_active_policies;
SELECT * FROM v_upcoming_renewals;
```

## Adding New Features

### Example: Add "Claims" Feature

1. **Database**: Add `claims` table in `schema.sql` with foreign keys to `insurance_policies`
2. **Backend Controller**: Create `backend/controllers/claim.controller.js` with CRUD methods
3. **Backend Routes**: Create `backend/routes/claim.routes.js` with auth + role middleware
4. **Register Routes**: Add `app.use('/api/claims', claimRoutes);` in `server.js`
5. **Frontend Service**: Create `src/services/claim.service.js` with API methods
6. **Frontend Page**: Create `src/pages/Claims.jsx` with table + modal form
7. **Add Route**: Add route in `App.jsx`: `<Route path="/claims" element={<ProtectedRoute><Claims /></ProtectedRoute>} />`
8. **Add Navigation**: Add menu item in `Sidebar.jsx` menuItems array

## Environment Configuration

### Backend .env Variables
- `PORT`: Server port (default 5000)
- `DB_*`: MySQL connection details
- `JWT_SECRET`: Must be strong random string in production
- `JWT_EXPIRE`: Token validity period (e.g., "7d")

### Frontend Build
- Development: `npm run dev` (Vite dev server with HMR)
- Production: `npm run build` → outputs to `dist/` folder

## Critical Files Reference

**Backend Core**:
- `server.js` - Entry point, middleware, route registration
- `config/database.js` - MySQL pool connection
- `middleware/auth.middleware.js` - JWT verification logic
- `middleware/role.middleware.js` - Role-based access control

**Frontend Core**:
- `src/App.jsx` - Route definitions
- `src/context/AuthContext.jsx` - Auth state + user info
- `src/services/api.js` - Axios instance + interceptors
- `src/components/ProtectedRoute.jsx` - Route guard wrapper

**Database**:
- `database/schema.sql` - Complete schema with foreign keys
- Views: `v_active_policies`, `v_upcoming_renewals` for common queries

## Performance Considerations

- **Database indexes**: Already on `user_id`, `family_group_id`, `policy_type`, `expiry_date`
- **Frontend charts**: Only render when data exists (check `array.length > 0`)
- **API calls**: Batch related calls with `Promise.all()` where possible
- **Connection pooling**: Already configured in database.js (10 connections)

## Upcoming Renewals Logic
Policies expiring within 60 days: `expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)`

## Premium Frequency Conversion
Monthly → Annual: `× 12`  
Quarterly → Annual: `× 4`  
Yearly → Annual: `× 1`

Use `calculateAnnualPremium()` helper for consistency.
