# Family Insurance Management Portal

A full-stack web application for managing family insurance policies with role-based access control. Built with React (Vite), Node.js (Express), and MySQL.

## 🚀 Features

### For Admin (Head of Family)
- 📊 **Comprehensive Dashboard**: View aggregated analytics across all family members
- 👥 **Family Member Management**: Create, update, activate/deactivate member accounts
- 📄 **Policy Management**: Full CRUD operations for all family policies
- 📈 **Advanced Analytics**: Charts, policy distribution, coverage analysis
- 🏢 **Insurer Management**: Manage insurance company information
- ⏰ **Renewal Tracking**: Monitor upcoming policy renewals

### For Family Members (Users)
- 📊 **Personal Dashboard**: View your own insurance metrics
- 📄 **Policy Management**: Manage your own policies
- 💰 **Financial Overview**: Track coverage amounts and premiums
- ⏰ **Renewal Alerts**: See your upcoming policy renewals

## 🛠️ Tech Stack

### Frontend
- **React 18** with **Vite** for fast development
- **Tailwind CSS** for modern, responsive UI
- **React Router v6** for navigation
- **Chart.js** with **react-chartjs-2** for data visualization
- **Axios** for API requests
- **React Icons** for UI icons

### Backend
- **Node.js** with **Express.js**
- **MySQL2** for database connectivity
- **JWT (jsonwebtoken)** for authentication
- **bcrypt** for password hashing
- **CORS** enabled for cross-origin requests
- **express-validator** for input validation

### Database
- **MySQL** with proper relational design
- Foreign key constraints
- Indexes for optimized queries
- Database views for common queries

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v16 or higher)
- **npm** (v7 or higher)
- **MySQL Server** (v8.0 or higher)
- **XAMPP** or standalone MySQL installation

## 🔧 Installation & Setup

### 1. Clone or Extract the Project

```bash
cd c:\xampp\htdocs\newinsuranceportal
```

### 2. Database Setup

#### Start MySQL Server
If using XAMPP, start the MySQL service from the XAMPP Control Panel.

#### Create Database and Import Schema

```bash
# Login to MySQL
mysql -u root -p

# Create database
CREATE DATABASE family_insurance_db;

# Exit MySQL
exit

# Import schema
mysql -u root -p family_insurance_db < database/schema.sql
```

#### Generate Password Hashes (Important!)

The sample data includes placeholder password hashes. You need to generate real hashes:

```bash
cd database
npm install bcrypt
node generate-hashes.js
```

Copy the generated UPDATE statements and run them in MySQL to set proper password hashes.

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file from example
copy .env.example .env

# Edit .env file and update database credentials
# Set JWT_SECRET to a secure random string

# Start backend server
npm run dev
```

The backend will run on `http://localhost:5000`

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will run on `http://localhost:3000`

## 🔐 Default Login Credentials

After setting up the database and generating password hashes:

**Admin Account:**
- Email: `john.smith@email.com`
- Password: `password123`

**User Account:**
- Email: `jane.smith@email.com`
- Password: `password123`

## 📁 Project Structure

```
newinsuranceportal/
├── backend/
│   ├── config/
│   │   └── database.js          # MySQL connection
│   ├── controllers/
│   │   ├── auth.controller.js   # Authentication logic
│   │   ├── user.controller.js   # User management
│   │   ├── policy.controller.js # Policy CRUD
│   │   ├── analytics.controller.js # Analytics data
│   │   └── insurer.controller.js   # Insurer management
│   ├── middleware/
│   │   ├── auth.middleware.js   # JWT verification
│   │   └── role.middleware.js   # Role-based access
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── user.routes.js
│   │   ├── policy.routes.js
│   │   ├── analytics.routes.js
│   │   └── insurer.routes.js
│   ├── .env.example
│   ├── package.json
│   └── server.js                # Entry point
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatsCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Policies.jsx
│   │   │   ├── FamilyMembers.jsx
│   │   │   └── Insurers.jsx
│   │   ├── services/
│   │   │   ├── api.js           # Axios instance
│   │   │   ├── auth.service.js
│   │   │   ├── user.service.js
│   │   │   ├── policy.service.js
│   │   │   ├── analytics.service.js
│   │   │   └── insurer.service.js
│   │   ├── utils/
│   │   │   └── helpers.js       # Utility functions
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── database/
│   ├── schema.sql               # Database schema
│   └── generate-hashes.js       # Password hash generator
└── README.md
```

## 🔌 API Endpoints

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for complete API reference.

### Quick Reference

**Authentication:**
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user

**Users (Admin only):**
- `GET /api/users` - List all family members
- `POST /api/users` - Create new member
- `PUT /api/users/:id` - Update member
- `DELETE /api/users/:id` - Deactivate member

**Policies:**
- `GET /api/policies` - Get policies (filtered by role)
- `POST /api/policies` - Create policy
- `PUT /api/policies/:id` - Update policy
- `DELETE /api/policies/:id` - Delete policy

**Analytics:**
- `GET /api/analytics/dashboard` - Dashboard metrics
- `GET /api/analytics/trends` - Policy trends (Admin only)

**Insurers:**
- `GET /api/insurers` - List insurers
- `POST /api/insurers` - Create insurer (Admin only)
- `PUT /api/insurers/:id` - Update insurer (Admin only)
- `DELETE /api/insurers/:id` - Delete insurer (Admin only)

## 🔒 Security Features

- **Password Hashing**: Bcrypt with salt rounds
- **JWT Authentication**: Secure token-based auth
- **Role-Based Access Control**: Admin vs User permissions
- **Data Isolation**: Users can only access their own data
- **SQL Injection Protection**: Parameterized queries
- **CORS Configuration**: Controlled cross-origin access

## 🎨 UI Features

- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern Dashboard**: Clean, intuitive interface
- **Data Visualization**: Charts and graphs using Chart.js
- **Real-time Updates**: Immediate data refresh after operations
- **Modal Forms**: User-friendly create/edit interfaces
- **Loading States**: Clear feedback during operations
- **Error Handling**: User-friendly error messages

## 🧪 Development Commands

### Backend
```bash
npm run dev     # Start with nodemon (auto-reload)
npm start       # Start production server
```

### Frontend
```bash
npm run dev     # Start development server
npm run build   # Build for production
npm run preview # Preview production build
```

## 🐛 Troubleshooting

### Database Connection Issues
- Verify MySQL server is running
- Check credentials in `.env` file
- Ensure database exists and schema is imported

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: Vite will automatically suggest alternative port

### Password Login Fails
- Ensure you've run the `generate-hashes.js` script
- Update database with generated password hashes

### API 401 Errors
- Clear browser localStorage
- Re-login to get fresh JWT token

## 📝 Environment Variables

### Backend (.env)
```
PORT=5000
NODE_ENV=development
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=family_insurance_db
DB_PORT=3306
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRE=7d
```

## 🚀 Production Deployment

1. Update environment variables for production
2. Build frontend: `npm run build`
3. Use production-grade web server (nginx, Apache)
4. Enable HTTPS
5. Use environment-specific database
6. Set strong JWT secret
7. Enable rate limiting
8. Configure proper CORS origins

## 📄 License

This project is open source and available for educational purposes.

## 👥 Support

For issues or questions:
1. Check the API documentation
2. Review the troubleshooting section
3. Inspect browser console and server logs
4. Verify database schema is correctly imported

## 🎯 Future Enhancements

- Email notifications for renewals
- Document upload for policies
- Premium payment tracking
- Multi-factor authentication
- Export data to PDF/Excel
- Mobile app development
- Claim tracking system
