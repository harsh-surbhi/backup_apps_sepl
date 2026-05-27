# Admin Organization Management Feature

## Overview
A dedicated organizational hierarchy management interface available exclusively to `vikas@surbhi.net`. This feature enables the creation and management of a hierarchical organizational structure with drag-and-drop user assignment capabilities.

## Access Control
- **Visibility**: Only `vikas@surbhi.net` can see the "Organization" menu item in the sidebar
- **Location**: Sidebar → Settings → Organization
- **Route**: `/?page=admin-org`

## Features

### 1. Left Panel - Active Directory Users
- **Display**: List of all active AD users from the system
- **Functionality**: 
  - Drag users from this list
  - Each user shows name and email
  - Styled as draggable cards

### 2. Right Panel - Organizational Hierarchy
- **Structure**: Tree-view with Director at the top
- **Features**:
  - Expandable/collapsible nodes
  - Drag-drop target zones
  - Remove user functionality
  - Add child roles capability
  - Visual hierarchy with indentation

### 3. Drag-and-Drop Workflow
1. Select a user from the left panel
2. Drag the user to any node in the organizational hierarchy (right panel)
3. Drop the user to assign them to that role/position
4. User appears under the target node

### 4. Visual Feedback
- Hovering over drop zone shows blue highlight
- Users appear in pill-style cards
- Hierarchy shows indentation and expand/collapse indicators
- Success/error messages displayed as toast notifications

## Component Architecture

### Frontend Components

#### AdminOrganization.tsx
- **Location**: `frontend/src/components/AdminOrganization.tsx`
- **Responsibilities**:
  - Render dual-panel layout
  - Handle drag-and-drop operations
  - Fetch AD users and org structure
  - Display tree hierarchy
  - Manage expand/collapse state
  - Error and success notifications

**Key State**:
```typescript
const [adUsers, setAdUsers] = useState<ADUser[]>([]);
const [orgStructure, setOrgStructure] = useState<OrgNode>(...);
const [draggedUser, setDraggedUser] = useState<ADUser | null>(null);
const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
```

### Sidebar Integration
- **File**: `frontend/src/components/Sidebar.tsx`
- **Changes**: Added "Organization" menu item visible only to vikas@surbhi.net
- **Icon**: Briefcase
- **Condition**: `isVikas` check

### App Integration
- **File**: `frontend/src/App.tsx`
- **Changes**: 
  - Added `admin-org` page case in renderContent()
  - Added access control check
  - Added to page labels

## Backend API Endpoints

### Location
`backend/src/routes/admin.ts`

### New Endpoints

#### GET `/admin/ad-users`
- **Purpose**: Retrieve all active AD users
- **Auth**: Required (vikas@surbhi.net)
- **Response**:
```json
[
  {
    "id": "user-azure-oid",
    "email": "user@example.com",
    "name": "John Doe",
    "givenName": "John",
    "surname": "Doe"
  }
]
```

#### GET `/admin/org-structure`
- **Purpose**: Retrieve organizational hierarchy
- **Auth**: Required (vikas@surbhi.net)
- **Response**:
```json
{
  "id": "director",
  "name": "Director",
  "role": "director",
  "children": [...]
}
```

#### POST `/admin/org-structure/:nodeId/users`
- **Purpose**: Add user to organization node
- **Auth**: Required (vikas@surbhi.net)
- **Body**:
```json
{
  "userId": "user-id",
  "email": "user@example.com",
  "name": "John Doe"
}
```

#### DELETE `/admin/org-structure/:nodeId/users/:userId`
- **Purpose**: Remove user from organization node
- **Auth**: Required (vikas@surbhi.net)

#### POST `/admin/org-structure/:parentNodeId/nodes`
- **Purpose**: Add new role/node to hierarchy
- **Auth**: Required (vikas@surbhi.net)
- **Body**:
```json
{
  "roleName": "Senior Manager"
}
```

## API Integration (Frontend)

### adminApi (frontend/src/services/api.ts)
```typescript
getADUsers: () => apiClient.get('/admin/ad-users'),
getOrgStructure: () => apiClient.get('/admin/org-structure'),
addUserToOrgNode: (nodeId, userId, email, name) => 
  apiClient.post(`/admin/org-structure/${nodeId}/users`, {...}),
removeUserFromOrgNode: (nodeId, userId) => 
  apiClient.delete(`/admin/org-structure/${nodeId}/users/${userId}`),
addOrgNode: (parentNodeId, roleName) => 
  apiClient.post(`/admin/org-structure/${parentNodeId}/nodes`, {...}),
```

## Data Structures

### ADUser Interface
```typescript
interface ADUser {
  id: string;           // Azure OID or user ID
  email: string;        // User email
  name: string;         // Full name
  givenName: string;    // First name
  surname: string;      // Last name
}
```

### OrgNode Interface
```typescript
interface OrgNode {
  id: string;           // Unique node ID
  name: string;         // Display name
  email?: string;       // User email (if user assigned)
  role: string;         // Role name
  children: OrgNode[]; // Child nodes
}
```

## UI Layout

### Left Panel (1/3 width)
- Blue gradient header: "Active Directory Users"
- List of draggable user cards
- Each card shows: Name and Email
- Blue background with hover effects

### Right Panel (2/3 width)
- Purple gradient header: "Organization Structure"
- Tree hierarchy view
- Expandable nodes with chevron icons
- Drop zones with dashed borders
- Remove buttons on nodes

## Styling

### Colors
- **Left Panel Header**: `from-blue-600 to-blue-700`
- **Right Panel Header**: `from-purple-600 to-purple-700`
- **User Cards**: `bg-blue-50`, `border-blue-200`
- **Drop Zones**: `border-dashed`, `border-gray-300`
- **Active Drop Zone**: `border-blue-400`, `bg-blue-50`

### Responsive Design
- Fixed full-screen layout (h-screen)
- Split panels with `w-1/3` and `w-2/3`
- Horizontal scrolling for long hierarchy
- Sticky headers

## Error Handling

### Frontend
- Toast notifications for success/error states
- Auto-dismiss after 3 seconds
- Error logging to console
- User-friendly error messages

### Backend
- Email validation for vikas@surbhi.net access
- 403 Forbidden for unauthorized users
- 400 Bad Request for missing fields
- 500 Internal Server Error with details

## Testing Checklist

- [ ] Verify "Organization" menu appears only for vikas@surbhi.net
- [ ] Verify "Organization" menu doesn't appear for other users
- [ ] Load AD users list on component mount
- [ ] Drag user from left panel
- [ ] Drop user on organization node
- [ ] Verify user adds to organization
- [ ] Expand/collapse organization nodes
- [ ] Remove user from organization
- [ ] Verify error messages display correctly
- [ ] Verify success messages display correctly
- [ ] Test with multiple users
- [ ] Verify UI responsiveness

## Future Enhancements

1. **Database Persistence**
   - Create `org_hierarchy` table for permanent storage
   - Store user-role assignments

2. **Advanced Features**
   - Edit node names
   - Delete nodes
   - Reorder nodes
   - Bulk user import
   - Export org chart (PDF/PNG)

3. **Audit Logging**
   - Track organizational changes
   - Maintain change history
   - User attribution

4. **Integration**
   - Sync with Azure AD groups
   - Automatic hierarchy suggestions
   - Team capacity tracking

5. **Visualization**
   - Better tree rendering (D3.js)
   - Org chart preview
   - Timeline view

## Security Considerations

1. **Access Control**
   - Hardcoded to vikas@surbhi.net
   - Email verification on each request
   - Consider environment variable for maintainability

2. **Input Validation**
   - Sanitize user inputs
   - Validate node IDs
   - Prevent XSS attacks

3. **Rate Limiting**
   - Consider rate limiting for drag-drop operations
   - Prevent bulk operations abuse

## Deployment Notes

1. **Backend Changes**
   - Added 5 new endpoints to admin routes
   - No database schema changes required (baseline)
   - Uses existing users table

2. **Frontend Changes**
   - New component: AdminOrganization.tsx
   - Updated: Sidebar.tsx, App.tsx, api.ts
   - New icons: Briefcase (from lucide-react)

3. **Build Process**
   - Frontend: `npm run build` ✅ Successful
   - Backend: `npm run build` ✅ Successful

## Support and Maintenance

### Troubleshooting

**Issue**: "Organization" menu not visible
- **Solution**: Verify user email is exactly `vikas@surbhi.net`
- **Check**: User object in Auth context

**Issue**: AD users not loading
- **Solution**: Check backend endpoint `/admin/ad-users`
- **Debug**: Open Network tab, verify request/response

**Issue**: Drag-drop not working
- **Solution**: Check browser console for JavaScript errors
- **Debug**: Verify event handlers firing

### Monitoring

Monitor these metrics:
- Number of users in organizational hierarchy
- Frequency of hierarchy changes
- Error rates on drag-drop operations
- Performance of tree rendering with many users

