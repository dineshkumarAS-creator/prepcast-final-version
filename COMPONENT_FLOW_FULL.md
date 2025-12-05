# Full Stack Component & Data Flow Architecture

This document provides a comprehensive overview of the **PrepCast AI** application architecture, detailing the interaction between frontend components, backend services, and the data processing pipeline.

## 1. High-Level Architecture

The application follows a **Client-Server-Database** model where:
*   **Client (Frontend)**: React-based SPA (Single Page Application) handling UI, local state, and in-memory data processing.
*   **Service Layer**: JavaScript modules acting as a bridge between the UI and Supabase.
*   **Backend (Supabase)**: Provides Authentication, PostgreSQL Database, and Object Storage.

---

## 2. Frontend Architecture

### Component Hierarchy
The application is structured as a tree of components, with `MainApp` acting as the central orchestrator.

```text
MainApp.jsx (Root Container & Navigation)
├── Sidebar (Navigation Menu)
├── Dashboard (Session Management View)
│   └── SessionCard (Display recent sessions)
├── PrepCastAI.jsx (Core Survey Processing Workflow)
│   ├── StepIndicator (Visual Progress Tracker)
│   ├── Sidebar (Logs & Quick Actions)
│   │
│   ├── [Step 0] Upload UI (File Selection)
│   ├── [Step 1] Schema UI (Column Detection)
│   ├── [Step 2] Cleaning Config UI (Imputation Rules)
│   │
│   ├── [Step 3] LiveEditMode.jsx (Excel-like Interface)
│   │   ├── LiveEditToolbar.jsx (Search, Sort, Undo/Redo)
│   │   └── Data Grid (Interactive Table)
│   │
│   ├── [Step 4] Weight Config UI (Statistical Weighting)
│   └── [Step 5] Report UI (Charts & Final Metrics)
│
└── DynamicFile.jsx (Alternative Workflow for Dynamic Sources)
```

### Key Components & Responsibilities

#### **1. MainApp.jsx**
*   **Role**: The application shell.
*   **Responsibilities**:
    *   Manages global state (current user, active view).
    *   Handles navigation between Dashboard, Survey Processing, and Templates.
    *   Orchestrates Session creation (`createSession`) and retrieval (`getSessions`).
    *   Manages the `SessionModal` for creating new projects.

#### **2. PrepCastAI.jsx**
*   **Role**: The "Brain" of the survey processing workflow.
*   **Responsibilities**:
    *   **State Management**: Holds the "Source of Truth" for the dataset (`rawData`, `processedData`, `statistics`).
    *   **Workflow Control**: Manages the 6-step linear wizard (Upload -> Schema -> Clean -> Edit -> Weight -> Report).
    *   **Processing Logic**: Calls utility functions to parse CSVs, detect domains (Gemini AI), and clean data.
    *   **Database Sync**: Periodically saves the session state (current step, config) to Supabase.

#### **3. LiveEditMode.jsx**
*   **Role**: An interactive, Excel-like data editor.
*   **Responsibilities**:
    *   **Local State**: Manages immediate UI updates for performance (typing in cells).
    *   **History**: Implements an Undo/Redo stack for data changes.
    *   **Delta Tracking**: Tracks exactly which cells/rows have changed (`changedCells` Map).
    *   **Communication**: Propagates changes back to `PrepCastAI` via `onUpdateData`.

#### **4. LiveEditToolbar.jsx**
*   **Role**: Control panel for the editor.
*   **Responsibilities**:
    *   Provides UI for Search, Filter, Sort, and Row Operations (Add/Delete).
    *   Visual formatting tools (Bold, Italic - currently visual only).

---

## 3. Backend & Services Architecture

The backend logic is encapsulated in `services/sessionService.js`, which abstracts direct Supabase calls.

### Service Layer (`sessionService.js`)

| Function Category | Key Functions | Description |
| :--- | :--- | :--- |
| **Session Mgmt** | `createSession`, `getSessions`, `updateSession` | CRUD operations for the `processing_sessions` table. |
| **File Mgmt** | `uploadSessionFile`, `uploadRawSessionFile` | Handles file uploads to Storage and records metadata in `session_files`. |
| **Activity Logs** | `logActivity` | Records user actions (e.g., "User X uploaded file Y") for audit trails. |
| **Collaboration** | `addCollaborator`, `getCollaborators` | Manages shared access to sessions. |

### Supabase Integration

#### **1. Database (PostgreSQL)**
*   **`processing_sessions`**: Stores high-level project info (name, description, current step).
*   **`session_files`**: Tracks files associated with a session (raw, cleaned, reports).
*   **`session_activity_logs`**: An append-only log of all actions.
*   **`user_profiles`**: Extended user information.

#### **2. Storage (Buckets)**
*   **`session-files`**: A private bucket for user data.
*   **Structure**: `/{userId}/{sessionId}/{uuid}_{filename}`
*   **Security**: Row Level Security (RLS) policies ensure users can only access their own folders.

---

## 4. Data Flow Diagrams

### A. User Session & File Upload Flow

```mermaid
sequenceDiagram
    participant User
    participant UI as MainApp/PrepCastAI
    participant Service as sessionService
    participant DB as Supabase DB
    participant Storage as Supabase Storage

    User->>UI: Creates New Session
    UI->>Service: createSession(userId, name)
    Service->>DB: INSERT into processing_sessions
    DB-->>UI: Returns Session ID

    User->>UI: Uploads CSV File
    UI->>Service: uploadRawSessionFile(sessionId, file)
    Service->>Storage: Upload to /session-files/{uid}/{sid}/...
    Service->>DB: UPDATE processing_sessions SET raw_file_path
    Service->>DB: INSERT into session_files (metadata)
    Service->>DB: logActivity("User uploaded file")
    UI->>UI: Parse File (PapaParse) & Update State
```

### B. Data Processing & Live Edit Flow

```mermaid
graph TD
    subgraph Client [Browser Memory]
        Raw[Raw Data Array] -->|Step 2: Clean| Cleaned[Processed Data Array]
        Cleaned -->|Step 3: Edit| LiveEdit[Live Edit Grid]
        
        LiveEdit -- User Edits Cell --> LocalState[Local State Update]
        LocalState -- onBlur --> ParentState[PrepCastAI State]
        
        ParentState -- Delta Clean --> ReClean[Re-Run Cleaning on Modified Rows]
        ReClean --> FinalData[Final Dataset]
        
        FinalData -->|Step 4: Weight| Stats[Statistical Analysis]
    end

    subgraph Server [Supabase]
        ParentState -.->|Auto-Save| DB_Session[Update Session Config]
    end
```

## 5. Key Features Implementation

### **Delta Cleaning**
Instead of re-processing the entire dataset (which could be 100k+ rows) after every edit, the system uses **Delta Cleaning**:
1.  User edits a cell.
2.  The row index is added to a `changedCells` Map.
3.  When "Re-Clean" is clicked, the cleaning service only processes the rows in that Map.
4.  The results are merged back into the main dataset.

### **Domain Detection**
1.  Upon file upload, the first 5 rows and column headers are sent to **Gemini AI**.
2.  Gemini analyzes the structure and returns a domain tag (e.g., "Healthcare", "Finance").
3.  The app automatically applies a `defaultConfig` (e.g., stricter outlier thresholds for Finance) based on this tag.
