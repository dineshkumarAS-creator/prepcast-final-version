# PrepCast-AI - Project Summary

## 🎯 Project Overview

**PrepCast-AI** is a comprehensive web application for processing, cleaning, and analyzing survey data with AI-powered domain detection. It provides an Excel-like interface for data manipulation, automated cleaning workflows, and statistical analysis for official statistics and research purposes.

---

## 🏗️ Architecture

### **Technology Stack**

#### Frontend
- **Framework**: React 18 (SPA - Single Page Application)
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: React Hooks (useState, useEffect, useCallback)
- **Data Visualization**: Recharts
- **File Parsing**: 
  - PapaParse (CSV)
  - XLSX (Excel files)
- **Icons**: Lucide React

#### Backend
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **AI Integration**: Google Gemini AI (for domain detection)

#### Key Libraries
- `papaparse` - CSV parsing
- `xlsx` - Excel file handling
- `recharts` - Data visualization
- `lucide-react` - Icon library

---

## 📁 Project Structure

```
PrepCastAi-master/
├── components/
│   ├── App.jsx                    # Root component with auth routing
│   ├── MainApp.jsx                # Dashboard & session management
│   ├── PrepCastAI.jsx             # Core 6-step workflow engine
│   ├── LiveEditMode.jsx           # Excel-like data editor
│   ├── LiveEditToolbar.jsx        # Toolbar for live edit mode
│   ├── Sidebar.jsx                # Progress, logs, file management
│   ├── SessionCard.jsx            # Session display cards
│   ├── StepIndicator.jsx          # Workflow progress indicator
│   ├── DataPreviewModal.jsx       # Data preview modal
│   ├── BackButton.jsx             # Navigation component
│   ├── LoginPage.jsx              # Authentication UI
│   └── SupabaseFileUploader.jsx  # File upload component
│
├── services/
│   ├── sessionService.js          # Supabase session CRUD operations
│   ├── geminiService.js           # AI domain detection
│   ├── dataProcessor.js           # Data cleaning & weighting algorithms
│   └── supabaseSetup.js           # Database initialization
│
├── database/
│   ├── create_tables.sql          # Core table schemas
│   ├── remaining_tables.sql       # Extended table schemas
│   ├── supabase_setup.sql         # Complete database setup
│   ├── update_workflow_schema.sql # Workflow-specific updates
│   ├── update_schema_pinned.sql   # Pin feature schema
│   ├── fix_schema.sql             # Missing columns fix
│   └── storage_setup.sql          # Storage bucket configuration
│
├── constants.js                   # Domain configurations
├── supabaseClient.js              # Supabase client initialization
├── index.jsx                      # React entry point
├── index.html                     # HTML entry point
├── index.css                      # Global styles
└── vite.config.js                 # Vite configuration
```

---

## 🔄 Core Workflow (6 Steps)

### **Step 0: Data Upload**
- Drag & drop or click to upload CSV/Excel files
- File validation and parsing
- Upload to Supabase Storage
- AI-powered domain detection (Healthcare, Finance, Education, etc.)

### **Step 1: Schema & Domain**
- Display detected columns
- Show AI-detected domain
- Preview data structure
- Apply domain-specific default configurations

### **Step 2: Data Cleaning Configuration**
- Configure missing value handling (mean, median, mode, drop)
- Set outlier detection method (IQR, Z-score)
- Enable/disable rule validation
- Preview cleaning rules

### **Step 3: Live Edit Mode** ⭐
- **Excel-like interface** with:
  - Inline cell editing
  - Row selection and deletion
  - Add new rows
  - Search/filter functionality
  - Column sorting
  - Undo/Redo (50-step history)
  - Delta cleaning (re-clean only edited cells)
  - Changed cell tracking with visual indicators

### **Step 4: Weighting & Analysis**
- Configure survey weights
- Design weight calculations
- Margin of error computation
- Statistical analysis

### **Step 5: Reporting**
- Generate comprehensive statistics
- Interactive charts (Bar charts, distributions)
- Export options (CSV, JSON)
- Download everything (raw + cleaned + report)

---

## 🗄️ Database Schema

### **Core Tables**

#### `processing_sessions`
Stores session metadata and workflow state.
```sql
- id (UUID, PK)
- user_id (UUID, FK → auth.users)
- session_name (TEXT)
- session_type (TEXT)
- description (TEXT)
- tags (TEXT[])
- is_public (BOOLEAN)
- is_pinned (BOOLEAN)
- current_step (INTEGER)
- cleaning_config (JSONB)
- weight_config (JSONB)
- statistics (JSONB)
- original_record_count (INTEGER)
- raw_file_path (TEXT)
- cleaned_file_path (TEXT)
- report_file_path (TEXT)
- last_accessed (TIMESTAMPTZ)
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### `session_files`
Tracks uploaded files and processing status.
```sql
- id (UUID, PK)
- session_id (UUID, FK → processing_sessions)
- file_name (TEXT)
- file_path (TEXT)
- bucket_name (TEXT)
- file_size (BIGINT)
- file_type (TEXT)
- file_data (JSONB)
- processing_status (TEXT)
- original_row_count (INTEGER)
- cleaned_row_count (INTEGER)
- is_processed (BOOLEAN)
- processed_at (TIMESTAMPTZ)
- uploaded_by (UUID, FK → auth.users)
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### `session_activity_logs`
Audit trail for all session activities.
```sql
- id (UUID, PK)
- session_id (UUID, FK → processing_sessions)
- user_id (UUID, FK → auth.users)
- activity_type (TEXT)
- activity_details (TEXT)
- metadata (JSONB)
- created_at (TIMESTAMPTZ)
```

#### `user_profiles`
Extended user information.
```sql
- id (UUID, PK, FK → auth.users)
- full_name (TEXT)
- organization (TEXT)
- avatar_url (TEXT)
- preferences (JSONB)
- created_at (TIMESTAMPTZ)
- updated_at (TIMESTAMPTZ)
```

#### Additional Tables
- `session_collaborators` - Multi-user collaboration
- `session_processing_steps` - Step-by-step tracking
- `session_exports` - Export history
- `processing_templates` - Reusable configurations
- `session_data_sources` - Dynamic data sources

### **Storage Buckets**
- `session-files` - Raw and processed data files
- `user-avatars` - User profile pictures

### **Row Level Security (RLS)**
All tables have RLS policies ensuring users can only access their own data or shared sessions.

---

## 🎨 Key Features

### **1. Session Management**
- ✅ Create, open, pin, delete sessions
- ✅ Smart sorting (Pinned → Recent → Alphabetical)
- ✅ Progress tracking with visual rings
- ✅ File status badges (Raw, Cleaned, Report)
- ✅ Auto-save every 15 seconds
- ✅ Session persistence across page reloads

### **2. File Management**
- ✅ Drag & drop upload
- ✅ CSV and Excel support
- ✅ Supabase Storage integration
- ✅ File status tracking
- ✅ Download options for each file type
- ✅ **Preview modal** - View data in-app before downloading

### **3. AI-Powered Domain Detection**
- ✅ Google Gemini AI integration
- ✅ Automatic domain classification:
  - Healthcare
  - Finance
  - Education
  - Retail
  - Government
  - General
- ✅ Domain-specific default configurations
- ✅ 5-second timeout with fallback

### **4. Live Edit Mode** (Excel-like)
- ✅ Inline cell editing
- ✅ Undo/Redo (50-step history)
- ✅ Row operations (add, delete, select)
- ✅ Search across all columns
- ✅ Column sorting (ascending/descending)
- ✅ Changed cell tracking with visual indicators
- ✅ Delta cleaning (re-clean only edited cells)
- ✅ Freeze header row
- ✅ Responsive design

### **5. Data Cleaning**
- ✅ Missing value imputation (mean, median, mode, drop)
- ✅ Outlier detection (IQR, Z-score)
- ✅ Rule-based validation
- ✅ Delta cleaning for efficiency
- ✅ Cleaning logs and history

### **6. Statistical Analysis**
- ✅ Weighted statistics
- ✅ Margin of error calculation
- ✅ Interactive visualizations (Recharts)
- ✅ Distribution analysis
- ✅ Export to CSV/JSON

### **7. Export & Download**
- ✅ Download raw data
- ✅ Download cleaned data
- ✅ Download final report
- ✅ "Download Everything" (ZIP with all files)
- ✅ Export to CSV format

### **8. UI/UX Enhancements**
- ✅ Premium card-based design
- ✅ Responsive layout
- ✅ Real-time progress indicators
- ✅ Processing logs with color-coded messages
- ✅ Smooth animations and transitions
- ✅ Dark mode support (via Tailwind)
- ✅ Accessible design

---

## 🔧 Recent Fixes & Improvements

### **Performance Optimization**
1. **Gemini AI Timeout** - Added 5-second timeout to prevent hanging
2. **Auto-save** - Implemented 15-second auto-save for session state
3. **Session Loading** - Load data from Supabase Storage on session open

### **Bug Fixes**
1. **React Key Error** - Fixed duplicate keys in logs by using `crypto.randomUUID()`
2. **Supabase Schema Errors** - Fixed missing columns (`current_step`, `cleaning_config`, etc.)
3. **Download Button State** - Fixed disabled state when returning to session
4. **Cell Editing with Sorting** - Fixed row identification in sorted/filtered data
5. **Undo/Redo** - Implemented robust history management

### **New Features**
1. **Data Preview Modal** - View data in-app before downloading
2. **Pin Sessions** - Pin important sessions to the top
3. **File Status Badges** - Visual indicators for file availability
4. **Delta Cleaning** - Re-clean only edited cells for efficiency
5. **Session Persistence** - Restore session state from database

---

## 🚀 Setup & Installation

### **Prerequisites**
- Node.js 16+
- npm or yarn
- Supabase account

### **Installation Steps**

1. **Clone the repository**
   ```bash
   cd PrepCastAi-master
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Supabase**
   - Create a Supabase project
   - Update `supabaseClient.js` with your credentials:
     ```javascript
     const supabaseUrl = 'YOUR_SUPABASE_URL';
     const supabaseAnonKey = 'YOUR_SUPABASE_ANON_KEY';
     ```

4. **Run database setup**
   - Execute `fix_schema.sql` in Supabase SQL Editor
   - Execute `supabase_setup.sql` for complete setup
   - Execute `storage_setup.sql` for storage buckets

5. **Configure Google Gemini AI**
   - Get API key from Google AI Studio
   - Update `geminiService.js` with your API key

6. **Start development server**
   ```bash
   npm run dev
   ```

7. **Access the app**
   - Open `http://localhost:5173/`

---

## 📊 Data Flow

### **Upload Flow**
```
User uploads file → Parse CSV/Excel → Upload to Supabase Storage 
→ Detect domain with Gemini AI → Store metadata in database 
→ Display in UI → Enable download
```

### **Processing Flow**
```
Raw Data → Configure Cleaning → Apply Rules → Live Edit 
→ Delta Clean → Configure Weights → Calculate Statistics 
→ Generate Report → Export
```

### **Session Flow**
```
Create Session → Upload Data → Process (6 steps) → Auto-save 
→ Close Session → Reopen → Load from Storage → Resume
```

---

## 🔐 Security

### **Authentication**
- Supabase Auth with email/password
- Protected routes
- Session-based access control

### **Row Level Security (RLS)**
- All tables have RLS policies
- Users can only access their own data
- Collaborators have controlled access

### **Storage Security**
- Files stored in user-specific folders
- RLS policies on storage buckets
- Secure file paths

---

## 🎯 Use Cases

1. **Survey Data Processing** - Clean and analyze survey responses
2. **Statistical Analysis** - Generate weighted statistics for research
3. **Data Quality Improvement** - Identify and fix data issues
4. **Official Statistics** - Process government/institutional data
5. **Research Projects** - Collaborative data analysis
6. **Data Cleaning Workflows** - Automated cleaning pipelines

---

## 📈 Future Enhancements (Potential)

- [ ] Real-time collaboration
- [ ] Advanced visualizations (pivot tables, heatmaps)
- [ ] Custom cleaning rules editor
- [ ] API integration for external data sources
- [ ] Scheduled processing
- [ ] Email notifications
- [ ] Advanced export formats (PDF, Excel with formatting)
- [ ] Data versioning
- [ ] Audit trail dashboard
- [ ] Mobile app

---

## 🐛 Known Issues & Limitations

1. **Large Files** - Performance may degrade with files >10MB (consider pagination)
2. **Browser Compatibility** - Optimized for Chrome/Edge (test on Firefox/Safari)
3. **Gemini API Rate Limits** - May hit rate limits with frequent uploads
4. **Export Size** - Large datasets may cause browser memory issues

---

## 📝 Important Files to Run SQL

Before running the application, execute these SQL files in your Supabase SQL Editor **in order**:

1. **`supabase_setup.sql`** - Complete database setup (tables, RLS, triggers)
2. **`storage_setup.sql`** - Storage buckets and policies
3. **`update_workflow_schema.sql`** - Workflow-specific columns
4. **`update_schema_pinned.sql`** - Pin feature
5. **`fix_schema.sql`** - Missing columns fix (IMPORTANT!)

---

## 🎓 Key Learnings & Best Practices

### **React Patterns**
- Component composition for reusability
- Custom hooks for complex logic
- Controlled components for forms
- Optimistic UI updates

### **State Management**
- Single source of truth in parent component
- Derived state with `useMemo`
- Callback memoization with `useCallback`
- History management for undo/redo

### **Supabase Integration**
- RLS for security
- Storage for large files
- Real-time subscriptions (optional)
- Efficient queries with `.select()`

### **Performance**
- Lazy loading for large datasets
- Debouncing for auto-save
- Pagination for tables
- Memoization for expensive calculations

---

## 👥 Credits

**Developer**: Sridhar (with AI assistance)
**AI Assistant**: Antigravity (Google Deepmind)
**Framework**: React + Vite
**Backend**: Supabase
**AI**: Google Gemini

---

## 📄 License

This project is for educational and research purposes.

---

## 📞 Support

For issues or questions:
1. Check the console for error messages
2. Verify Supabase credentials
3. Ensure all SQL scripts are executed
4. Check browser compatibility
5. Review the processing logs in the sidebar

---

**Last Updated**: December 6, 2025
**Version**: 1.0.0
**Status**: Production Ready ✅
