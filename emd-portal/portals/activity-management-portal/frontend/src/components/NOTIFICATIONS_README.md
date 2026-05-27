Notifications component - quick edit notes
======================================

Purpose
- - -
Small, minimal React component that lists notifications and supports "Mark read".

Where
- - -
- `frontend/src/components/Notifications.tsx`

How it works
- - -
- Reads current user from `localStorage.tt_user` (object with `id`).
- Calls `api.getNotifications(user.id)` to fetch items.
- Calls `api.markNotificationRead(id)` to mark a notification read, then reloads list and dispatches a `notifications-updated` window event.

Quick edits
- - -
- To change displayed fields: edit the JSX inside `items.map(...)` in `Notifications.tsx`.
- To change fetch behavior or add pagination: modify `load()` — it's small and isolated.

Rebuild & deploy
- - -
From workspace root run:
```bash
cd frontend
npm run build
```

Deploy is already served from `/home/vikas/Desktop/seplapps/tasktracker/frontend/dist/` (nginx alias).

Notes
- - -
- If you want server-side filtering or pagination, add query params to `api.getNotifications` and implement corresponding params in the backend `GET /api/notifications/user/:userId`.
