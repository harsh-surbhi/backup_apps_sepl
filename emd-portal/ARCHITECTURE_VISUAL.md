# Multi-Upload PDF Architecture - Visual Diagram

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND LAYER                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │              ViewLettersPage Component                      │ │
│  ├────────────────────────────────────────────────────────────┤ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────┐  │ │
│  │  │ View Letters Table                                    │  │ │
│  │  ├──────────────────────────────────────────────────────┤  │ │
│  │  │ Letter | File | Tags | By | Status | Uploads | Acts │  │ │
│  │  ├──────────────────────────────────────────────────────┤  │ │
│  │  │ LET-1  │ -    │ -    │ Me │ Aprv'd │ 2 [+]  │ 👁📄 │  │ │
│  │  │ LET-2  │ -    │ -    │ Me │ Aprv'd │ 0 [+]  │ 👁📄 │  │ │
│  │  │ LET-3  │ -    │ -    │ Me │ Draft  │ 1      │ ✎📄  │  │ │
│  │  └──────────────────────────────────────────────────────┘  │ │
│  │                           │                                   │ │
│  │                    Click [👁] to open                        │ │
│  │                           │                                   │ │
│  │                           ▼                                   │ │
│  │  ┌──────────────────────────────────────────────────────┐  │ │
│  │  │ Preview Modal                                         │  │ │
│  │  ├──────────────────────────────────────────────────────┤  │ │
│  │  │ [Letter Content] [Invoice.pdf] [Receipt.pdf]  [×]    │  │ │
│  │  ├──────────────────────────────────────────────────────┤  │ │
│  │  │                                                        │  │ │
│  │  │  ┌────────────────────────────────────────────────┐   │  │ │
│  │  │  │  Currently Viewing:                            │   │  │ │
│  │  │  │  [Letter Content / PDF from activeUploadTabId]│   │  │ │
│  │  │  │                                                │   │  │ │
│  │  │  │  - Letter Content: LetterDocument component   │   │  │ │
│  │  │  │  - PDF Upload: <iframe src="/api/.../...">    │   │  │ │
│  │  │  │                                                │   │  │ │
│  │  │  └────────────────────────────────────────────────┘   │  │ │
│  │  └──────────────────────────────────────────────────────┘  │ │
│  │                           │                                   │ │
│  │            Click Tab Button to Switch                        │ │
│  │                           │                                   │ │
│  │                    setActiveUploadTabId(id)                  │ │
│  │                                                              │ │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              │ HTTP Request
                              │
┌─────────────────────────────────────────────────────────────────┐
│                         BACKEND LAYER                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Express Routes                                              │ │
│  ├────────────────────────────────────────────────────────────┤ │
│  │ GET  /letters              → listLetters (with upload_count)│ │
│  │ GET  /letters/:id          → getLetter (with pdf_uploads)  │ │
│  │ GET  /letters/:id/uploads  → listLetterPdfUploads          │ │
│  │ GET  /letters/:id/uploads/:uploadId → downloadPdfUpload    │ │
│  │ POST /letters/:id/mapped-pdf → uploadLetterMappedPdf       │ │
│  └────────────────────────────────────────────────────────────┘ │
│                              │                                    │
│                              ▼                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Controllers (letters.ts)                                    │ │
│  ├────────────────────────────────────────────────────────────┤ │
│  │                                                              │ │
│  │ • listLetterPdfUploads() - Query all uploads for letter    │ │
│  │ • downloadLetterPdfUpload() - Serve PDF file               │ │
│  │ • attachPdfUploads() - Hydrate letter with upload array    │ │
│  │ • ensureLegacyMappedPdfMigrated() - Auto-migrate old data  │ │
│  │ • ensureLetterUploadsTable() - Create table if not exists  │ │
│  │                                                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                              │                                    │
│                              ▼                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Database Layer (MySQL)                                      │ │
│  ├────────────────────────────────────────────────────────────┤ │
│  │                                                              │ │
│  │ Table: letter_pdf_uploads                                   │ │
│  │ ┌────────────────────────────────────────────────────────┐ │ │
│  │ │ id | letter_id | stored_path | file_name | file_mime  │ │ │
│  │ │ file_size | uploaded_at | uploaded_by | created_at    │ │ │
│  │ ├────────────────────────────────────────────────────────┤ │ │
│  │ │ 1  │ 42      │ /uploads... │ invoice.pdf │ applic... │ │ │
│  │ │ 2  │ 42      │ /uploads... │ receipt.pdf │ applic... │ │ │
│  │ │ 3  │ 42      │ /uploads... │ label.pdf   │ applic... │ │ │
│  │ │ 4  │ 43      │ /uploads... │ contract.pdf│ applic... │ │ │
│  │ └────────────────────────────────────────────────────────┘ │ │
│  │                                                              │ │
│  │ Indexes:                                                     │ │
│  │ • letter_id - Fast lookup of all uploads for letter        │ │
│  │ • uploaded_at - Chronological ordering                     │ │
│  │                                                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                              │                                    │
│                              ▼                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ Storage Layer                                               │ │
│  ├────────────────────────────────────────────────────────────┤ │
│  │                                                              │ │
│  │ Primary: Azure Blob Storage                                 │ │
│  │ • Secure, scalable cloud storage                           │ │
│  │ • SAS URL authentication                                    │ │
│  │ • Auto-cleanup on letter deletion                          │ │
│  │                                                              │ │
│  │ Fallback: Local Filesystem                                  │ │
│  │ • uploads/letters-mapped/                                   │ │
│  │ • For dev/testing environments                              │ │
│  │                                                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## State Flow Diagram

```
User Interface State Management:

┌─────────────────────────────────────────┐
│ Initial State                            │
├─────────────────────────────────────────┤
│ selectedLetter = null                   │
│ activeUploadTabId = null                │
│ pdf_uploads = []                        │
└─────────────────────────────────────────┘
         │
         │ User clicks eye icon
         │
         ▼
┌─────────────────────────────────────────┐
│ Modal Opens                              │
├─────────────────────────────────────────┤
│ selectedLetter = { id: 42, ... }        │
│ activeUploadTabId = null (default)      │
│ pdf_uploads = [                         │
│   { id: 1, file_name: "inv.pdf" },     │
│   { id: 2, file_name: "rec.pdf" },     │
│   { id: 3, file_name: "label.pdf" }    │
│ ]                                       │
│                                          │
│ Display: Letter Content (default)       │
│ Tabs: [Letter Content] [inv.pdf] ...    │
└─────────────────────────────────────────┘
         │
         │ User clicks "inv.pdf" tab
         │
         ▼
┌─────────────────────────────────────────┐
│ Tab Switched                             │
├─────────────────────────────────────────┤
│ selectedLetter = { id: 42, ... }        │
│ activeUploadTabId = 1                   │
│ pdf_uploads = [...]                     │
│                                          │
│ Display: PDF with id=1                  │
│ Tabs: [Letter Content] [inv.pdf ✓] ... │
└─────────────────────────────────────────┘
         │
         │ User clicks close button
         │
         ▼
┌─────────────────────────────────────────┐
│ Modal Closed (Reset)                    │
├─────────────────────────────────────────┤
│ selectedLetter = null                   │
│ activeUploadTabId = null                │
│ pdf_uploads = []                        │
└─────────────────────────────────────────┘
```

## Upload Flow Diagram

```
┌──────────────────────────────────────┐
│ User clicks [+] button               │
└──────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│ File picker opens                    │
│ (PDF files only)                     │
└──────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│ User selects file                    │
└──────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│ POST /letters/:id/mapped-pdf         │
│ (with file as multipart/form-data)   │
└──────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│ Backend processes:                   │
│ • Validate PDF                       │
│ • Store file (Azure/local)           │
│ • Create letter_pdf_uploads entry    │
│ • Update upload_count                │
│ • Return updated letter + uploads    │
└──────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│ Frontend updates:                    │
│ • Refresh letters table              │
│ • Update upload_count display        │
│ • Add new tab if modal open          │
│ • Show success message               │
└──────────────────────────────────────┘
         │
         ▼
┌──────────────────────────────────────┐
│ User sees:                           │
│ • [+1] in upload count               │
│ • New tab in preview                 │
│ • ✓ Upload successful message        │
└──────────────────────────────────────┘
```

## Data Structure Relationships

```
letters (existing table)
│
├─ id
├─ letter_number
├─ subject
├─ upload_count (computed from letter_pdf_uploads)
├─ mapped_pdf_name (legacy, kept for compatibility)
├─ mapped_pdf_uploaded_at (legacy)
└─ mapped_pdf_path (legacy)
    │
    │ Referenced by
    │
    ▼
letter_pdf_uploads (new table)
├─ id (unique per upload)
├─ letter_id (FK to letters.id)
├─ stored_path (Azure/local storage path)
├─ file_name (original filename)
├─ file_mime (MIME type)
├─ file_size (bytes)
├─ uploaded_at (timestamp)
├─ uploaded_by (user ID)
└─ created_at (server timestamp)

Relationships:
• 1 Letter → Many Uploads
• Each upload is immutable (append-only)
• Latest upload syncs to legacy fields
• Deletion of letter cascades to all uploads
```

## Component Hierarchy

```
App
├─ AuthContext
├─ ViewLettersPage
│  ├─ Search/Filter Controls
│  ├─ Letters Table
│  │  └─ Row for each letter
│  │     ├─ Uploads column
│  │     │  ├─ Count display
│  │     │  └─ [+] button → openMappedPdfPicker()
│  │     └─ Actions column
│  │        └─ [👁] button → openLetter()
│  │
│  ├─ Preview Modal (conditional)
│  │  ├─ Tab Section (if pdf_uploads.length > 0)
│  │  │  ├─ [Letter Content] button
│  │  │  │  └─ onClick: setActiveUploadTabId(null)
│  │  │  │
│  │  │  └─ For each upload:
│  │  │     └─ [FileName] button
│  │  │        └─ onClick: setActiveUploadTabId(upload.id)
│  │  │
│  │  ├─ Content Area (if loadingDetail)
│  │  │  └─ Loading spinner
│  │  │
│  │  ├─ Content Area (if activeUploadTabId !== null)
│  │  │  └─ <iframe src="/api/letters/:id/uploads/:uploadId" />
│  │  │
│  │  └─ Content Area (else)
│  │     └─ <LetterDocument subject={...} ... />
│  │
│  └─ Hidden PDF Render Container (for exporting)
│     └─ <LetterDocument ... exportMode />
│
└─ Hidden File Input
   └─ <input ref={uploadInputRef} type="file" />
```

## Key State Variables

```typescript
// Table display state
const [letters, setLetters] = useState<LetterSummary[]>([]);
const [loading, setLoading] = useState(true);
const [upload_count, setUpload_count] = useState(0); // Per letter

// Modal display state
const [selectedLetter, setSelectedLetter] = useState<LetterDetail | null>(null);
const [loadingDetail, setLoadingDetail] = useState(false);

// Tab management (NEW)
const [activeUploadTabId, setActiveUploadTabId] = useState<number | null>(null);
// - null: show Letter Content
// - number: show PDF with that upload ID

// Upload/download state
const [uploadingLetterId, setUploadingLetterId] = useState<number | null>(null);
const [downloadingLetterId, setDownloadingLetterId] = useState<number | null>(null);
const [uploadTargetLetterId, setUploadTargetLetterId] = useState<number | null>(null);

// Error handling
const [shareError, setShareError] = useState('');
const [deleteError, setDeleteError] = useState('');
const [uploadSuccess, setUploadSuccess] = useState('');
```

## Event Flow

```
User Interaction → State Update → Re-render → DOM Update

Example 1: Open Letter
━━━━━━━━━━━━━━━━━
User clicks eye icon
    ↓
openLetter(letterId)
    ↓
setLoadingDetail(true)
setSelectedLetter(null)
setActiveUploadTabId(null)        ← Reset tab
    ↓
Fetch from /api/letters/:id
    ↓
setSelectedLetter(response.data)
setLoadingDetail(false)
    ↓
Component re-renders
    ↓
Modal appears with tabs (if pdf_uploads.length > 0)
Default shows "Letter Content" (activeUploadTabId === null)

Example 2: Switch Tab
━━━━━━━━━━━━━━━━━
User clicks "invoice.pdf" tab
    ↓
onClick: setActiveUploadTabId(upload.id)
    ↓
activeUploadTabId = 1 (invoice's ID)
    ↓
Component re-renders
    ↓
Conditional rendering changes:
  • activeUploadTabId !== null is TRUE
  • Renders iframe instead of LetterDocument
  • src="/api/letters/:id/uploads/1"
    ↓
iframe loads and displays PDF
```

This architecture provides a seamless, type-safe multi-upload experience while maintaining full backward compatibility with the existing single-PDF system.
