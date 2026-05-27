# Multi-Upload PDF Feature - User Guide

## What's New? 🎉

The letter preview system now supports **uploading and viewing multiple PDFs per letter** with a convenient tabbed interface.

## How to Use

### 1. Upload Multiple PDFs

**Before:** Only one PDF per letter (mapped PDF)  
**Now:** Upload as many PDFs as needed

Steps:
1. Go to "View Letters" page
2. Find an **approved letter** in the table
3. Look at the "Uploads" column to see how many PDFs are uploaded
4. Click the **"+" button** to add another PDF
5. Select a PDF file from your computer
6. File uploads automatically
7. The upload count increments

### 2. View Uploaded PDFs

**In the Preview Modal:**

1. Click the **eye icon** to open letter preview
2. If the letter has uploaded PDFs, you'll see **tabs** at the top:
   - **"Letter Content"** tab - Shows the original letter document
   - **"Upload 1", "Upload 2", etc.** tabs - Each shows an uploaded PDF
3. Click any tab to switch between documents
4. The active tab is highlighted in violet

### 3. Tab Interface

```
┌─────────────────────────────────────────┐
│ Letter Preview                        [×] │
├─────────────────────────────────────────┤
│ [Letter Content] [Invoice.pdf] [Quote.pdf] │
├─────────────────────────────────────────┤
│                                         │
│  ┌─────────────────────────────────┐   │
│  │                                 │   │
│  │   Current Tab Content           │   │
│  │   (Letter or PDF Preview)       │   │
│  │                                 │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

**Tab Types:**
- Tabs with violet background = currently viewing
- Tabs with gray background = available to view
- Hover over tabs to see full filename

### 4. View Letters Table Changes

New "Uploads" column added:
```
┌────────────────────────────────────────┐
│ Letter        | Status   | Uploads     │
├────────────────────────────────────────┤
│ LET-001       | Approved │ 2  [+]      │
│ LET-002       | Approved │ 0  [+]      │
│ LET-003       | Draft    │ 1           │
└────────────────────────────────────────┘
```

- Shows total number of uploaded PDFs
- **[+]** button only appears for approved letters
- Click **[+]** to upload more PDFs directly from table

## Features

✅ **Multiple uploads per letter** - No limit on how many PDFs you can upload  
✅ **Tabbed viewing** - Switch between letter content and each PDF easily  
✅ **Upload history** - All uploads are preserved and tracked  
✅ **Easy access** - Plus button right in the table for quick uploads  
✅ **Backward compatible** - Existing single PDF system still works  
✅ **File management** - Upload count shows at a glance  

## Technical Details

### Table Structure
- **Uploads Column**: Between Status and Actions
- **Content**: Count + Plus button (for approved letters only)

### Preview Modal
- **Tabs appear when**: Letter has at least one uploaded PDF
- **Default view**: "Letter Content" (original document)
- **PDF view**: Embedded iframe showing uploaded PDF
- **Tab naming**: Shows filename or "Upload #" if unnamed

### Data Storage
- Uploads stored in: `letter_pdf_uploads` table
- Each upload tracked with: filename, size, upload date, uploaded by
- Legacy mapped_pdf_path automatically migrated to new system

## Troubleshooting

**Q: Why can't I upload a PDF?**  
A: PDFs can only be uploaded for **approved letters**. Draft or pending letters don't have the upload option.

**Q: How do I see what PDFs are uploaded?**  
A: Check the "Uploads" column in the View Letters table, or open the preview modal to see all tabs.

**Q: Can I delete an uploaded PDF?**  
A: Currently, all uploads are preserved. Contact admin if you need to remove a specific upload.

**Q: What file formats are supported?**  
A: Only PDF files (.pdf) are supported for uploads.

**Q: Do I lose my uploads if I delete a letter?**  
A: Yes - when a letter is deleted, all its uploads are deleted as well. Be careful!

## Examples

### Scenario 1: Creating a Complete Dossier
1. Create and approve letter "Invoice Submission"
2. Upload invoice.pdf
3. Upload receipt.pdf
4. Upload shipping_label.pdf
5. Preview shows 3 tabs - view all documents without leaving the modal

### Scenario 2: Replacing a Document
1. Letter has old_contract.pdf uploaded
2. Click **[+]** button and upload new_contract.pdf
3. Both versions are in the system
4. Preview shows both in separate tabs
5. You can compare versions side-by-side

### Scenario 3: Sharing Multiple Documents
1. Letter has 5 uploaded PDFs
2. Share the letter via email
3. Recipient can view all 5 PDFs in the preview modal
4. They can switch between them without downloading

## Behind the Scenes

When you upload a PDF:
1. File is validated (must be PDF)
2. Size is recorded
3. Upload timestamp is recorded
4. Uploader name is recorded
5. File is stored securely
6. Letter's upload_count increments
7. New tab appears in preview modal

The system automatically:
- Converts old single-PDF links to new upload format
- Maintains backward compatibility
- Enforces access controls
- Tracks upload history
- Cleans up files when letters are deleted
