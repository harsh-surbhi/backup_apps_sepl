# Task Tracker Frontend
React + TypeScript + Tailwind CSS frontend for the Task Tracker application.

## Setup

```bash
cd tasktracker/frontend
npm install
npm run dev
```

Development server will run on `http://localhost:5005` with API proxy to `http://localhost:5004`.

## Building

```bash
npm run build
```

## Features

- **Dashboard**: Overview of tasks, meetings, and metrics
- **Tasks**: Full CRUD operations for tasks with filtering
- **Meetings**: Schedule and manage meetings with client information
- **Reports**: Activity reports and team performance analytics
- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Role-based Access**: Different views for sales executives, managers, and admins

## Project Structure

```
src/
├── components/          # React components
│   ├── Dashboard.tsx   # Dashboard component with metrics
│   ├── Tasks.tsx       # Tasks management
│   └── Meetings.tsx    # Meetings scheduler
├── api.ts              # API client with axios
├── App.tsx             # Main app with routing
├── Login.tsx           # Login page
├── main.tsx            # Entry point
└── index.css           # Global styles
```

## API Integration

All API calls are made through the `api.ts` client with:
- Automatic token management (JWT stored in localStorage)
- Request/response interceptors
- Error handling with automatic logout on 401

## Authentication

Login requires email address. The backend validates with Azure AD and returns JWT token.
Token is stored in localStorage and sent with all requests.
