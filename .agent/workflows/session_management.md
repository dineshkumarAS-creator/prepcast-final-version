---
description: Session Management Workflow
---
# Session Management Workflow

This workflow outlines the process for managing user sessions in the PrepCast AI application, including creating, updating, and interacting with session data.

## 1. Session Creation

When a user initiates a new session (e.g., "New Survey Processing"), the following steps occur:

1.  **User Action**: User clicks "New Session" button in the UI.
2.  **Frontend Logic**:
    *   `MainApp.jsx` handles the UI interaction.
    *   `SessionModal.jsx` collects session details (name, type, description, tags).
    *   `createSession` function in `sessionService.js` is called.
3.  **Backend Interaction (Supabase)**:
    *   A new row is inserted into the `processing_sessions` table.
    *   `user_id` is set to the current authenticated user.
    *   `session_type` (e.g., 'survey', 'dynamic') is stored.
    *   `status` is initialized to 'active'.
4.  **State Update**:
    *   The new session object is returned.
    *   The UI updates to show the new session in the list.
    *   The user is automatically navigated to the session view.

## 2. File Upload (Raw Data)

For survey sessions, users upload a raw data file:

1.  **User Action**: User selects a file in the "Upload" step.
2.  **Frontend Logic**:
    *   `PrepCastAI.jsx` receives the file.
    *   `uploadRawSessionFile` in `sessionService.js` is called.
3.  **Backend Interaction**:
    *   **Storage**: The file is uploaded to the `session-files` bucket under the path: `userId/sessionId/<uuid>_<filename>`.
    *   **Database**: The `processing_sessions` table is updated:
        *   `raw_file_path` is set to the storage path.
        *   `last_accessed` is updated.
4.  **UI Feedback**: Success message is shown, and the workflow advances to the next step.

## 3. Session Loading & Navigation

When a user clicks on an existing session:

1.  **User Action**: Click on a session card in the Dashboard.
2.  **Frontend Logic**:
    *   `openSession` in `MainApp.jsx` is triggered.
    *   `updateSession` is called to update `last_accessed`.
    *   `getSessionDownloadUrls` fetches signed URLs for any existing files (raw, cleaned, report).
3.  **UI Update**:
    *   The view switches to `PrepCastAI` (for survey) or `DynamicFile` (for dynamic).
    *   The `SessionFileHandler` component displays available files and download buttons.

## 4. Data Processing & Live Edit

During the processing steps:

1.  **Processing**: Data is cleaned and transformed (client-side or server-side).
2.  **Live Edit**:
    *   User interacts with the Excel-like grid (`LiveEditMode.jsx`).
    *   Edits are tracked in local state.
    *   "Re-Clean Deltas" triggers re-processing of modified rows.
3.  **Saving Progress**:
    *   Intermediate states can be saved to `session_processing_steps` (optional/future).
    *   Final cleaned data is uploaded to storage.

## 5. Final Export

When processing is complete:

1.  **User Action**: User clicks "Export" or "Generate Report".
2.  **Backend Interaction**:
    *   Cleaned CSV/Excel is uploaded to `session-files` (path stored in `cleaned_file_path`).
    *   PDF Report is uploaded (path stored in `report_file_path`).
    *   `updateSessionProcessedFiles` updates the session record.
3.  **Download**: User can download these files via `SessionFileHandler`.

## Key Components

*   **`sessionService.js`**: Core service for all Supabase interactions.
*   **`MainApp.jsx`**: Orchestrates session state and view switching.
*   **`SessionFileHandler.jsx`**: Manages file UI within a session.
*   **`LiveEditMode.jsx`**: Advanced data editor.

## Database Schema

*   **`processing_sessions` Table**:
    *   `id` (UUID, PK)
    *   `user_id` (UUID, FK)
    *   `session_name` (Text)
    *   `session_type` (Text)
    *   `raw_file_path` (Text)
    *   `cleaned_file_path` (Text)
    *   `report_file_path` (Text)
    *   `last_accessed` (Timestamp)
    *   ...other metadata

## Storage Structure

*   **Bucket**: `session-files`
*   **Path**: `{userId}/{sessionId}/{filename}`
