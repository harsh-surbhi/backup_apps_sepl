# TABLE RESIZING - USER GUIDE

## 🎯 What's New?

You can now **manually resize table columns and rows** by dragging the cell borders. This gives you precise control over your table layout without relying on automatic sizing.

## 📚 Quick Start (60 Seconds)

### To Resize a Column:
1. **Create or click a table** in your letter
2. **Hover over any cell** and look for a **blue line on the right edge**
3. **Click and drag to the right** to make the column wider (or left to make it narrower)
4. **Release the mouse** — the entire column updates
5. **Done!** Your letter saves automatically

### To Resize a Row:
1. **Hover over any table cell** and look for a **blue line on the bottom edge**
2. **Click and drag downward** to make the row taller (or upward to make it shorter)
3. **Release the mouse** — the entire row updates
4. **Done!** Your changes are saved

## 🎨 Visual Indicators

When you hover over a table cell, you'll see:

| What You See | What It Does |
|-------------|-------------|
| 🔵 **Blue line on right edge** | Click + drag to resize column width |
| 🔵 **Blue line on bottom edge** | Click + drag to resize row height |
| Light blue cell background | Both resize options available |

Your cursor will also change:
- **↔ (arrows pointing left/right)** = Column resize mode
- **↕ (arrows pointing up/down)** = Row resize mode

## 💾 Your Changes Are Saved

✅ **Automatic saving**: Changes save automatically to your letter
✅ **Persistent**: Resized dimensions stay when you close and reopen the letter
✅ **In exports**: PDF and Word documents keep your custom sizes
✅ **Multi-page tables**: Resizing works across all pages

## 🔍 Common Tasks

### Make all columns equal width
1. Resize the first column to desired width
2. Manually resize other columns to match
3. (Future feature: "Distribute evenly" button coming soon)

### Make row taller for merged cells
1. Click the bottom edge of the row
2. Drag downward to increase height
3. Release to apply to entire row

### Very narrow column for checkboxes
1. Drag right edge of column left
2. Goes down to 30px minimum (prevents too-small cells)
3. Perfect for checkboxes or small icons

### Precise table layout
1. Resize each column individually
2. Adjust rows for vertical spacing
3. Create professional-looking reports

## ⚙️ How It Works Behind the Scenes

- Column widths are saved with each cell
- Row heights are saved with each row
- Data stored as HTML attributes (`data-colWidth` and `data-rowHeight`)
- No complicated settings to change
- Just drag and drop — that's it!

## 🐛 Troubleshooting

### "I can't see the blue handles"
- **Check**: Make sure you're hovering **at the very edge** of the cell (within 6 pixels)
- **Try**: Hover slowly from the cell toward the border
- **Or**: Refresh your browser (Ctrl+Shift+R) and try again

### "The resize isn't working"
- **Check**: Are you in edit mode? (Not viewing a read-only letter)
- **Try**: Hard refresh (Ctrl+Shift+R) to clear cache
- **Or**: Close and reopen the letter

### "My changes disappeared"
- **Check**: Is your letter saved? (Auto-save should have triggered)
- **Try**: Refresh the page (Ctrl+R)
- **Or**: Reload the letter from the list

### "Column width keeps changing"
- **This is normal** if your letter is moving to different pages
- **Solution**: Adjust dimensions after document is finalized
- **Tip**: Resize rows and columns last, after adding all content

## 🎓 Tips & Tricks

💡 **Tip 1**: Resize multiple times for precise sizing
- Click and drag, adjust, then adjust again if needed
- No limit on how many times you can resize

💡 **Tip 2**: Use with existing table features
- Merge cells, then resize the merged area
- Add rows, then adjust their heights
- Works with all table operations

💡 **Tip 3**: Different tables have different sizes
- Resizing one table doesn't affect others
- Each table maintains its own custom sizes
- Handy for reports with multiple tables

💡 **Tip 4**: Resize before finalizing
- Makes sure layout looks exactly right
- PDF and Word exports match your sizing
- Pro tip: Leave some space for adjustments

## 📱 Mobile & Touch

✅ **Works on tablets and phones** too!
- Tap and hold to start dragging
- Drag to resize (same as desktop)
- Release to apply changes

## 🚫 Limits & Constraints

- **Minimum column width**: 30 pixels (prevents unusable cells)
- **Minimum row height**: 30 pixels (ensures readability)
- **No maximum**: Make columns as wide as needed
- **Synchronized**: All cells in a column resize together (intentional)

## 📞 Need Help?

- **Quick questions**: Check the Quick Reference below
- **Detailed info**: See "TABLE_RESIZING_FEATURE.md"
- **Technical details**: See "table-resizing-implementation-summary.md"

## ✨ What's Better Now?

| Before | Now |
|--------|-----|
| ❌ Column widths automatic | ✅ Manually control each column |
| ❌ Can't adjust row height | ✅ Drag to adjust any row |
| ❌ Table layouts unpredictable | ✅ Precise professional layouts |
| ❌ Export sizes differ from editor | ✅ Exports match exactly |

## 🎉 You're Ready!

Start resizing tables in your next letter. It's intuitive, fast, and your changes are automatically saved.

---

**Questions?** See the quick reference or detailed documentation files.

**Enjoying the feature?** Let us know what you'd like to see next!

---

**Version**: 1.0 | **Status**: ✅ Ready for Use | **Last Updated**: April 22, 2026

### Quick Reference Card

```
┌─────────────────────────────────────────┐
│   TABLE RESIZING - ONE-PAGE CHEAT SHEET │
├─────────────────────────────────────────┤
│                                         │
│  RESIZE COLUMN:                        │
│  1. Hover right edge (watch for blue)  │
│  2. Click + drag horizontally           │
│  3. Release = Column resized            │
│                                         │
│  RESIZE ROW:                           │
│  1. Hover bottom edge (watch for blue) │
│  2. Click + drag vertically             │
│  3. Release = Row resized               │
│                                         │
│  AUTO-SAVES:  ✅                        │
│  PDF EXPORT:  ✅                        │
│  WORD EXPORT: ✅                        │
│                                         │
│  Minimum sizes: 30px × 30px             │
│  Works with merge/split/add operations  │
│                                         │
└─────────────────────────────────────────┘
```

**Happy letter writing!** 📝
