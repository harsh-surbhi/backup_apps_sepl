# Task Management Portal - Visual Design Guide

## 🎨 UI Component Library

### 1. Sidebar Navigation

```
┌─────────────────────────────────────────┐
│  ✓ TaskFlow                             │
│    Productivity Hub                     │
├─────────────────────────────────────────┤
│  👤 John Doe                            │
│     john@company.com                    │
├─────────────────────────────────────────┤
│ MENU                                    │
│ 🏠 Dashboard                            │
│ ✓ Tasks          ↓                      │
│   └ List View                           │
│   └ Kanban Board                        │
│   └ Calendar                            │
│ 📅 Meetings                             │
│ 📊 Analytics          [NEW]             │
│🔔 Notifications       [5]               │
├─────────────────────────────────────────┤
│ ADMIN                                   │
│ 🛡️  Admin Panel                         │
│ 👥 Organisation                         │
├─────────────────────────────────────────┤
│ [🚪 Logout]                             │
└─────────────────────────────────────────┘
```

**Colors & Styling**:
- Background: Dark Slate (900-800 gradient)
- Text: White with opacity variations
- Active: Blue highlight (#2563eb)
- Admin: Orange highlight (#ea580c)
- Hover: Slate-700/50 background
- Transitions: 200ms ease-in-out

### 2. Header Bar

```
┌──────────────────────────────────────────────────────┐
│ Dashboard                                             │
│ Welcome back, John! Keep crushing those tasks 💪    │
│                                                      │
│              [🔍 Search]  [⭐Stats] [🔔] [⚙️]        │
└──────────────────────────────────────────────────────┘

Quick Stats (Expanded):
┌────────────┬────────────┬────────────┐
│ ✓ 5 Tasks  │ 🔥 12 Days │ ⏱️  2.5h   │
│ Today      │ Streak     │ Avg Time   │
└────────────┴────────────┴────────────┘
```

**Colors & Styling**:
- Background: White
- Border: Gray-200 bottom border
- Title: 24px Bold
- Subtitle: 14px Gray-500
- Stats background: Gradient (blue/yellow/green)
- Sticky position: z-index 30

### 3. Task Card

```
FULL MODE:
┌──────────────────────────────────────────┐
│ [✓]  Project Proposal          [⭐]      │
│                                           │
│ Finish the Q1 project proposal by EOW    │
│                                           │
│ [General]  [HIGH]  [Today]               │
│                                           │
│  Planned  │ 🚩 High  │ Today            │
│                                           │
│  [✏️ Edit]          [🗑️ Delete]          │
└──────────────────────────────────────────┘

COMPACT MODE:
┌─────────────────────────────────────┐
│ [○] Project Proposal                │
│     📅 Today    [✏️] [🗑️]            │
└─────────────────────────────────────┘
```

**Colors & Priority**:
- HIGH: Red-50 background, Red-600 text
- MEDIUM: Yellow-50 background, Yellow-600 text
- LOW: Green-50 background, Green-600 text

**Status Icons**:
- Planned: Circle (Gray)
- In Progress: Clock (Blue)
- Completed: CheckCircle (Green)
- Pending: AlertCircle (Orange)

### 4. Dashboard Grid

```
┌────────────────────────────────────────────────────────┐
│  Welcome Back! [New Task Button]                        │
│  You're on a 12-day streak! Keep it up.                │
└────────────────────────────────────────────────────────┘

┌──────────────────┬──────────────┬──────────────┐
│ Productivity     │   Streak     │  Completed   │
│ Score: 87%       │   12 days    │   24 tasks   │
│ [===========>]   │              │              │
│ +5% from last wk │  🏆          │   ✓          │
└──────────────────┴──────────────┴──────────────┘

┌──────────────────┬──────────────┬──────────────┐
│ In Progress      │   Pending    │              │
│ 5 active tasks   │ 2 need help  │              │
│ ⏱️               │ ⚠️            │              │
└──────────────────┴──────────────┴──────────────┘

┌──────────────────────────────┬──────────────────┐
│ Upcoming Tasks               │ Recent Activity  │
│ • Finish proposal (High)     │ ✓ Completed      │
│ • Review feedback (Med)      │   Weekly standup │
│                              │ 2 hours ago      │
│                              │                  │
│                              │ ✓ Created        │
│                              │   Q1 planning    │
│                              │ 4 hours ago      │
└──────────────────────────────┴──────────────────┘

┌──────────────────────────────────────────────────────┐
│  You're Crushing It! 🚀                              │
│  Your productivity is outstanding! Keep maintaining  │
│  this momentum.                                      │
└──────────────────────────────────────────────────────┘
```

### 5. Task Card States

```
DEFAULT STATE:
┌────────────────────────────────┐
│ [○] Task Title                 │
│     Description preview         │
│     [Category] [HIGH]          │
│     Status │ Priority │ Date   │
└────────────────────────────────┘

HOVER STATE:
┌────────────────────────────────┐
│ [○] Task Title                 │
│     Description preview         │
│     [Category] [HIGH]          │
│     Status │ Priority │ Date   │
│                                │
│  [✏️ Edit]      [🗑️ Delete]   │  ← Appears on hover
└────────────────────────────────┘

COMPLETED STATE:
┌────────────────────────────────┐
│ [✓] ~~Task Title~~             │
│     ~~Description preview~~     │
│     [Category] [HIGH]          │
│     ✓ Complete │ ... │ Date    │
└────────────────────────────────┘

OVERDUE STATE:
┌────────────────────────────────┐
│ [!] Task Title                 │
│     Description preview         │  ← Red border
│     [Category] [HIGH]          │  ← Red background
│     Status │ Priority │ OVERDUE│  ← Red text
└────────────────────────────────┘
   ↑ Red border (2px)
```

## 📱 Responsive Breakpoints

### Mobile (< 640px)

```
SIDEBAR (Collapsed):
[☰] ← Hamburger menu
│
├─ When open:
│  ┌──────────────────┐
│  │ • Dashboard      │
│  │ • Tasks          │
│  │ • Meetings       │
│  │ • Logout         │
│  └──────────────────┘

HEADER:
[☰] Dashboard      [🔔]
Welcome, John!

CONTENT (Single column):
[Task Card 1]
[Task Card 2]
[Task Card 3]
```

### Tablet (640px - 1024px)

```
┌────┐┌──────────────────────┐
│ ≡  ││ Dashboard    [🔔][⚙️] │
├────┤├──────────────────────┤
│    ││ [Task 1]  [Task 2]  │
│ S  ││ [Task 3]  [Task 4]  │
│ I  ││ [Task 5]  [Task 6]  │
│ D  ││                      │
│ E  ││ [Upcoming Tasks]    │
│ B  ││ • Task 1            │
│ A  ││ • Task 2            │
│ R  ││                      │
└────┘└──────────────────────┘
```

### Desktop (> 1024px)

```
┌─────────────────────────────────────────────────┐
│ ☰ Dashboard      Welcome, John!  [🔍] [🔔] [⚙️] │
├────────────┬───────────────────────────────────┤
│            │ [Task 1]  [Task 2]  [Task 3]      │
│ Dashboard  │ [Task 4]  [Task 5]  [Task 6]      │
│ • Tasks    │                                    │
│ • Meetings │ [Upcoming Tasks] │ [Activity]    │
│ • Reports  │ • Task 1         │ Recent:       │
│            │ • Task 2         │ ✓ Completed   │
│ Admin      │                  │ • Task        │
│ • Panel    │                  │                │
│ • Org      │                  │ 2 hours ago   │
└────────────┴───────────────────────────────────┘
```

## 🎨 Color Swatches

### Primary Colors
- **Blue**: #2563eb `bg-blue-600` - Main actions
- **Indigo**: #4f46e5 `bg-indigo-600` - Secondary
- **Green**: #10b981 `bg-green-600` - Success
- **Red**: #ef4444 `bg-red-600` - Danger
- **Yellow**: #f59e0b `bg-yellow-600` - Warning
- **Slate**: #1e293b `bg-slate-800` - Dark

### Task Priorities
```
HIGH:   bg-red-50      text-red-600
MEDIUM: bg-yellow-50   text-yellow-600
LOW:    bg-green-50    text-green-600
```

### Status Colors
```
Planned:      Gray-400
In Progress:  Blue-500
Completed:    Green-500
Pending:      Orange-500
```

## 🔤 Typography

### Headings
```
H1: 32px, Bold, Gray-900
H2: 24px, Semibold, Gray-900
H3: 20px, Semibold, Gray-900
```

### Body Text
```
Base: 16px, Regular, Gray-600
Small: 14px, Regular, Gray-500
Tiny: 12px, Regular, Gray-400
```

### Interactive
```
Link: 14px, Medium, Blue-600 (underline on hover)
Button: 14px, Semibold, uppercase
Badge: 12px, Bold, mixed colors
```

## 🎯 Icon Usage

### Lucide React Icons

```
Navigation:
- Home (Dashboard)
- CheckCircle2 (Tasks)
- Calendar (Meetings)
- BarChart3 (Reports)
- Shield (Admin)

Status:
- CheckCircle (Completed)
- Clock (In Progress)
- Circle (Planned)
- AlertCircle (Pending)

Priority:
- Flag (Priority indicator)

Actions:
- Edit2 (Edit)
- Trash2 (Delete)
- Plus (Add)
- Search (Search)
- Bell (Notifications)

Utility:
- ChevronDown (Expand/collapse)
- Calendar (Dates)
- Star (Favorite)
- Tag (Category)
```

## ✨ Animation & Transitions

### Hover Effects
```css
button:hover { 
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  transition: all 200ms ease-in-out;
}

card:hover {
  border-color: #2563eb;
  box-shadow: 0 10px 25px rgba(0,0,0,0.1);
}
```

### Micro-interactions
```
Button press: 100ms
Card transition: 200ms
Sidebar slide: 300ms
Modal appear: 250ms (ease-out)
Loading spinner: 1s (infinite)
```

### Skeleton Loading
```
[████] ← Shimmer animation
[████]
[████]
Duration: 800ms, repeats
```

## 🎬 User Flow

```
1. User opens app
   ↓
2. Sees Dashboard with:
   - Productivity stats
   - Upcoming tasks
   - Recent activity
   ↓
3. Can navigate via Sidebar:
   - Switch to List/Board/Calendar view
   - Create new task
   - View notifications
   ↓
4. Task actions available:
   - Checkbox to complete
   - Star to favorite
   - Edit to modify
   - Delete to remove
   ↓
5. Status updates reflected:
   - Immediately on card
   - In stats dashboard
   - In activity timeline
```

---

## 📐 Spacing & Sizing

### Card Dimensions
- **Full Card**: 100% width × auto height
- **Padding**: 24px
- **Border Radius**: 8px
- **Border Width**: 2px

### Button Sizes
- **Large**: 44px height × 100% width
- **Medium**: 36px height × auto width
- **Small**: 32px height × auto width
- **Icon**: 20px × 20px

### Typography Sizes
- **Gap between elements**: 16px
- **Padding around text**: 12px
- **Margin bottom titles**: 8px

---

**Design System Version**: 1.0
**Last Updated**: February 18, 2026
**Status**: Production Ready
