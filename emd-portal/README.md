# Easy Reminder - Product Expiry Management System

A modern, secure web application for managing product expiry dates and automated email notifications using Azure AD authentication.

## 📋 Features

### Authentication & Security
- **Azure AD (Microsoft Entra ID) SSO** - Enterprise-grade authentication
- **JWT Token-based** - Secure API access
- **Role-based access** - Only authenticated users can access
- **Session management** - Automatic token refresh

### Product Management
- **Add/Edit/Delete Products** - Full CRUD operations
- **Product Fields**:
  - Product Name
  - Vendor/Company Name
  - Purchase Date
  - Expiry Date
  - Price (INR)
  - Notes/Details
  - Multiple Notification Emails per product

### Dashboard & Analytics
- **Summary Cards**:
  - Total registered products
  - Products expiring soon (within 30 days)
  - Expired products
  - Active notifications
- **Quick Statistics** - Real-time data updates

### Notification System
- **Automated Email Reminders**:
  - 30 days before expiry (configurable)
  - Multiple recipient emails per product
  - Beautiful HTML email templates
  - Scheduled background jobs using node-cron

- **Notification Center**:
  - View notification history
  - Track sent/pending/failed notifications
  - Notification status monitoring

### Filters & Search
- **Advanced Filtering**:
  - By status (Active, Expiring Soon, Expired)
  - By product name
  - By vendor/company name
- **Real-time Search** - Fast product lookup

### User Settings
- **Email Configuration**:
  - Primary notification email
  - Configurable reminder period (7, 14, 30, 60 days)
  - Enable/disable notifications
- **Preferences** - User-specific settings storage

## 🏗️ Architecture

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** - Responsive UI framework
- **Lucide React** - Beautiful icons
- **MSAL** - Microsoft authentication library
- **Axios** - HTTP client
- **React Router** - Client-side navigation

### Backend
- **Node.js** with Express.js
- **TypeScript** - Type-safe code
- **MySQL 2** - Relational database
- **Nodemailer** - Email service
- **node-cron** - Background job scheduler
- **JWT** - Token authentication

### Database
- **MySQL** - 6 tables with relationships
- **Indexes** - Optimized queries
- **Foreign Keys** - Data integrity
- **Timestamps** - Audit trail

## 📁 Project Structure

```
easyreminder/
├── frontend/                          # React SPA
│   ├── src/
│   │   ├── components/               # UI Components
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── ProductList.tsx
│   │   │   ├── ProductModal.tsx
│   │   │   ├── Settings.tsx
│   │   │   └── Notifications.tsx
│   │   ├── pages/                    # Page components
│   │   │   ├── LoginPage.tsx
│   │   │   └── AuthCallback.tsx
│   │   ├── services/                 # API integration
│   │   │   └── api.ts
│   │   ├── context/                  # React Context
│   │   │   └── AuthContext.tsx
│   │   ├── config/                   # Configuration
│   │   │   └── msal.ts
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── .env.example
├── backend/                           # Node.js Express API
│   ├── src/
│   │   ├── controllers/              # Request handlers
│   │   │   ├── auth.ts
│   │   │   └── products.ts
│   │   ├── routes/                   # API routes
│   │   │   ├── auth.ts
│   │   │   └── products.ts
│   │   ├── middleware/               # Express middleware
│   │   │   └── auth.ts
│   │   ├── services/                 # Business logic
│   │   │   └── email.ts
│   │   ├── config/                   # Configuration
│   │   │   ├── database.ts
│   │   │   └── auth.ts
│   │   ├── jobs/                     # Background jobs
│   │   │   └── expiryChecker.ts
│   │   └── index.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── database-schema.sql               # Database initialization
├── package.json                      # Root package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js v16+ and npm
- MySQL 5.7+
- Azure AD / Microsoft Entra ID account

### Backend Setup

1. **Install dependencies**:
   ```bash
   cd backend
   npm install
   ```

2. **Create `.env` file**:
   ```bash
   cp .env.example .env
   ```
   Update with your configuration:
   - MySQL credentials
   - Azure AD credentials
   - Email service credentials
   - JWT secret

3. **Initialize database**:
   ```bash
   mysql -u root -p < ../database-schema.sql
   ```

4. **Start backend server**:
   ```bash
   npm run dev
   ```
   Server runs on `http://localhost:5000`

### Frontend Setup

1. **Install dependencies**:
   ```bash
   cd frontend
   npm install
   npm install -D @vitejs/plugin-react tailwindcss postcss autoprefixer
   npx tailwindcss init -p
   ```

2. **Create `.env` file**:
   ```bash
   cp .env.example .env
   ```
   Update with your Azure AD credentials.

3. **Update Tailwind config** (`tailwind.config.js`):
   ```js
   export default {
     content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
     theme: { extend: {} },
     plugins: [],
   }
   ```

4. **Start frontend development server**:
   ```bash
   npm start
   ```
   App runs on `http://localhost:3000`

### Run Both Servers Concurrently

From the root directory:
```bash
npm run dev
```

## 🔧 Configuration

### Azure AD Setup
1. Register application in Azure AD
2. Add Redirect URI: `http://localhost:3000/auth-callback` (dev) or `https://easyreminder.surbhi.net/auth-callback` (prod)
3. Create client secret
4. Copy Client ID, Tenant ID, and Secret to `.env` files

### Email Service Setup
For Gmail:
1. Enable 2-factor authentication
2. Generate "App Password"
3. Use app password as `EMAIL_PASSWORD`

For other services, update `EMAIL_SERVICE` and credentials accordingly.

### Production Deployment
1. Update URLs in environment files:
   - `FRONTEND_URL=https://easyreminder.surbhi.net`
   - `BACKEND_URL=https://api.easyreminder.surbhi.net`
   - Change redirect URI in Azure AD

2. Use production database
3. Set `NODE_ENV=production`
4. Use environment variables from your hosting platform
5. Enable HTTPS
6. Set strong JWT_SECRET

## 📊 API Endpoints

### Authentication
- `POST /api/auth/azure-callback` - Azure AD callback handler
- `GET /api/auth/me` - Get current user (requires auth token)

### Products
- `GET /api/products` - List all products (with filter & search)
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create new product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product
- `GET /api/products/dashboard-stats` - Get dashboard statistics

## 📧 Background Jobs

### Expiry Check Job
- **Schedule**: Daily at 9:00 AM
- **Function**: Checks products expiring within 30 days
- **Action**: Sends email notifications to all registered emails
- **Log**: Records in `notifications` table

### Cleanup Job
- **Schedule**: Weekly on Sunday at 2:00 AM
- **Function**: Deletes old notifications (>90 days)
- **Purpose**: Database maintenance

## 🔒 Security Features

- ✅ Azure AD SSO authentication
- ✅ JWT token-based API access
- ✅ Password hashing with bcryptjs
- ✅ CORS configuration
- ✅ SQL prepared statements
- ✅ Environment-based secrets management
- ✅ HTTPS ready

## 🎯 Future Enhancements

- [ ] Role-based access control (Admin, User, Viewer)
- [ ] Product categories and tags
- [ ] Renewal orders integration
- [ ] CSV/PDF export functionality
- [ ] Audit logs
- [ ] Multi-language support
- [ ] Mobile app
- [ ] API rate limiting
- [ ] Advanced reporting dashboard
- [ ] Bulk import products

## 🤝 Contributing

Guidelines for contributing to this project:
1. Follow existing code structure
2. Use TypeScript for type safety
3. Test changes before committing
4. Follow naming conventions

## 📄 License

This project is proprietary and confidential.

## 📞 Support

For support or issues, contact: support@easyreminder.com

---

**Hosting**: easyreminder.surbhi.net  
**Database**: MySQL  
**Authentication**: Azure AD / Microsoft Entra ID  
**Last Updated**: December 2024
