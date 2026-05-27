# Product Notifications - Quick Reference

## Access Product Notifications

### From Sidebar
1. Navigate to Product Portal
2. Click **"Notifications"** in sidebar (below Product Reminders)

### URL
```
/?page=products&subpage=notifications
```

## Features

### View Notifications
- **Filtered View**: Only product-related notifications appear
- **Product Details**: Shows vendor, expiry date, purchase date
- **Status Indicator**: Unread notifications highlighted

### Actions
| Action | Description |
|--------|-------------|
| Click Notification | Mark as read & navigate to product |
| Mark as Read | Mark individual notification as read |
| Delete | Remove individual notification |
| Mark All as Read | Mark all product notifications as read |

### Navigation Flow
```
Product Notifications
    ↓ (click notification)
Product List (product highlighted)
    ↓ (after 3 seconds)
Product List (normal view)
```

## Technical Implementation

### Component
```tsx
<ProductNotifications
  onNavigateToProduct={(productId) => {
    // Navigate back to ProductList with highlight
  }}
/>
```

### Notification Filtering
```typescript
notifications.filter(n => n.type === 'product')
```

### URL Parameters
- `?page=products&subpage=notifications` - View notifications
- `?page=products&highlight=123` - Highlight product #123

## User Benefits

✅ **Focused View**: See only product reminders, not task reminders  
✅ **Quick Navigation**: Click notification to go directly to product  
✅ **Visual Feedback**: Highlighted product row for easy identification  
✅ **Portal Context**: Stay within Product Portal application  
✅ **No Clutter**: Other application notifications don't appear here

## Integration Points

1. **Sidebar**: Product Portal → Notifications
2. **App.tsx**: Routing logic for subpage parameter
3. **ProductList**: Highlight parameter handling
4. **API**: Uses existing notificationsApi.getAll()

## Empty State
When no product notifications exist:
- Package icon displayed
- Message: "No product notifications"
- Suggestion: "You're all caught up with product reminders!"
