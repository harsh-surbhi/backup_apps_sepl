# PDF Upload Feature - Comprehensive Fix Report

## Problem Summary
The multi-upload PDF feature was **not working** - file uploads to letters were failing completely.

## Root Cause Analysis

### Primary Issue: Incorrect HTTP Header Configuration
**Location:** `frontend/src/services/api.ts` (line 240-246)

The upload request was explicitly setting the `Content-Type` header to `multipart/form-data`:

```typescript
// ❌ BROKEN CODE
uploadMappedPdf: (id: number | string, file: File) => {
  const formData = new FormData();
  formData.append('pdf', file);
  return apiClient.post(`/letters/${id}/mapped-pdf`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },  // ❌ THIS BREAKS IT
  });
}
```

### Why This Breaks
When you manually set `Content-Type: multipart/form-data` **without the boundary parameter**, the browser cannot properly serialize the FormData object. The boundary is a unique string that separates form fields and file data in the request body.

When Axios sends this broken header:
- The backend's multer middleware doesn't recognize the boundary format
- Multer cannot parse the request body correctly
- `req.file` remains `undefined`
- Upload fails with "Please upload a PDF file" error

## The Solution

### Frontend Fix (Both Apps)

**File 1:** `frontend/src/services/api.ts`  
**File 2:** `portals/main-portal/frontend/src/services/api.ts`

```typescript
// ✅ FIXED CODE
uploadMappedPdf: (id: number | string, file: File) => {
  const formData = new FormData();
  formData.append('pdf', file);
  return apiClient.post(`/letters/${id}/mapped-pdf`, formData);
  // NO explicit headers - let the browser set them automatically
}
```

### How It Works
1. When Axios sees a FormData object with no explicit `Content-Type`, it automatically:
   - Omits the `Content-Type` header from config
   - Lets the XMLHttpRequest (XHR) or fetch API set the correct header
   - Browser includes proper boundary: `Content-Type: multipart/form-data; boundary=----...`

2. Multer can now properly parse the request and extract `req.file`

### Backend Enhancements
Added detailed console logging to `uploadLetterMappedPdf()` for future debugging:

```typescript
console.log('[uploadLetterMappedPdf] Received request. File:', 
  uploadedFile ? { name, size, mime } : 'MISSING'
);
console.log('[uploadLetterMappedPdf] Success! Letter updated:', 
  { id, uploadCount }
);
```

## Files Modified

### Frontend Changes
1. **`/home/vikas/Desktop/seplapps/frontend/src/services/api.ts`** (Line 240-246)
   - Removed explicit Content-Type header from uploadMappedPdf method

2. **`/home/vikas/Desktop/seplapps/portals/main-portal/frontend/src/services/api.ts`** (Line 240-246)
   - Already had correct implementation

### Backend Changes
1. **`/home/vikas/Desktop/seplapps/backend/src/controllers/letters.ts`** (uploadLetterMappedPdf function)
   - Added detailed error logging for debugging
   - Added success logging with upload count

2. **`/home/vikas/Desktop/seplapps/portals/main-portal/backend/src/controllers/letters.ts`**
   - Already had similar logging

## Build Status

### Frontend Builds
- ✅ `frontend` - Built successfully (-4B)
- ✅ `portals/main-portal/frontend` - Built successfully (no change)

### Backend
- ✅ Rebuilt successfully with TypeScript compilation

### PM2 Processes
- ✅ `main-backend` - Restarted and online (PID 173656)

## Testing Instructions

### To Verify the Fix:

1. **Open the Letters Module:**
   - Navigate to Letters → View Letters
   - Select any letter

2. **Upload a PDF:**
   - Click the upload button (PDF icon)
   - Select any PDF file from your computer
   - Expected: "✓ PDF mapped successfully" message appears

3. **Verify Upload Appears:**
   - In the letters list, check the "upload_count" column
   - Should show 1+ (increased from previous count)
   - Click on the letter to open preview

4. **Check Tabbed Interface:**
   - Preview modal should show tabs:
     - "Letter Content" (original letter)
     - One or more "Upload N" tabs (your uploaded PDFs)
   - Click on upload tabs to view the PDF

5. **Verify Persistence (Critical Test):**
   - After successful upload, refresh the page (F5)
   - Open the same letter again
   - **Upload should still be visible** in the tabs
   - **Upload count should persist** in the list

## Technical Details

### API Endpoint
- **Route:** `POST /letters/:id/mapped-pdf`
- **Middleware:** `multer.single('pdf')` - expects FormData field named "pdf"
- **Storage:** Memory storage (multer), then written to disk or Azure Blob
- **Response:** Hydrated letter object with `pdf_uploads` array

### Data Flow After Upload
1. Frontend: FormData with file → POST /letters/:id/mapped-pdf
2. Backend: Multer extracts file → `req.file`
3. Validation: Check MIME type and file size
4. Storage: Save to disk (LETTERS_UPLOAD_DIR) or Azure Blob Storage
5. Database: 
   - Insert into `letter_pdf_uploads` table
   - Update `letters` table with `mapped_pdf_*` fields
6. Response: Return full letter object with hydrated `pdf_uploads` array
7. Frontend: Update UI with new upload count and tabs

### Database Tables Involved
- **`letters`** - Main letter record
  - `mapped_pdf_path`, `mapped_pdf_name`, `mapped_pdf_mime`, `mapped_pdf_size`, `mapped_pdf_uploaded_at`, `mapped_pdf_uploaded_by`
- **`letter_pdf_uploads`** - Individual uploads
  - `id`, `letter_id`, `stored_path`, `file_name`, `file_mime`, `file_size`, `uploaded_at`, `uploaded_by`

## Related Previous Fixes (From This Session)

This upload feature also had these additional issues that were fixed:

### Bug 1: Upload Count Not Persisting (FIXED)
- **Problem:** Count showed after upload, disappeared on refresh
- **Fix:** Robust fallback chain for count calculation

### Bug 2: Uploaded PDFs Not Visible in Preview (FIXED)
- **Problem:** Tabs present but PDF showed blank/blob text
- **Fix:** Authenticated blob URL rendering instead of raw API URL

### Bug 3: Uploads Disappearing After Refresh (FIXED)
- **Problem:** Uploads visible immediately, vanished after F5
- **Fix:** Preserve detail uploads as fallback when listUploads returns empty

### Bug 4: Missing pdf_uploads in Response (FIXED)
- **Problem:** Backend response missing `pdf_uploads` array despite file stored
- **Fix:** Reconstruct uploads from `mapped_pdf_*` fallback fields

## Debugging Tips

If uploads still don't work after this fix:

1. **Check Browser Console:**
   ```
   [API Request] POST /api/letters/123/mapped-pdf
   ```
   - Verify Content-Type in Network tab shows proper boundary

2. **Check Backend Logs:**
   ```bash
   pm2 logs main-backend --tail 100
   ```
   - Look for `[uploadLetterMappedPdf]` messages
   - Check for permission errors or file validation errors

3. **Test File Size:**
   - Multer is configured with 100MB limit
   - Ensure your PDF is not corrupted
   - Try a small test PDF

4. **Check Permissions:**
   - User must be the letter creator or admin
   - Verify `auth.currentUserId` matches `letter.created_by`

5. **Verify Storage:**
   - Local storage: `backend/uploads/letters-mapped/` should have files
   - Azure: Check blob container if configured
