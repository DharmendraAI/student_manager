# 🎓 StudentHub Pro — Full-Stack Student Management System

A modern, full-stack **Student Management System** built with **React (Vite)** and **Node.js (Express)**. It features role-based user authentication (Self Sign-Up & Login), real-time search & filtering, Grid/Table view switching, CSV export, student profile drawers, and persistent JSON file storage.

---

## ✨ Key Features

- **🔐 User Authentication (Sign Up & Login):** New users can register with their own Full Name, Username, and Password (SHA-256 hashed) to add, edit, or delete records.
- **📊 Analytics Dashboard:** Tracks total enrolled students, average attendance percentage, pending fee cases, and unique technical skills.
- **📋 Dual View Modes:** Switch seamlessly between **Card Grid View** and **Compact Table View**.
- **🔍 Multi-Criteria Filtering & Sorting:** Filter by Course or Fee Status (`Paid` / `Pending`), search by Name, Roll No, or Skill, and sort by ID, Name (A–Z / Z–A), or Attendance.
- **👤 Student Profile Drawer:** Click any student card or row to view full academic and contact details.
- **📥 One-Click CSV Export:** Download the filtered student directory directly as a `.csv` spreadsheet.
- **💾 Persistent Storage:** Automatically stores user accounts (`users.json`) and student records (`students.json`) on the backend.

---

## 📁 Project Structure

```text
StudentHub-Pro/
├── Backend/
│   ├── server.js          # Express REST API & Authentication
│   └── package.json       # Backend dependencies
├── my-first-react-app/
│   ├── public/
│   ├── src/
│   │   ├── App.jsx        # Main React application & UI components
│   │   ├── App.css        # Responsive modern styling
│   │   └── main.jsx       # React DOM entry point
│   ├── index.html
│   ├── package.json       # Frontend dependencies
│   └── vite.config.js     # Vite configuration
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm**

### 1. Start the Backend Server
```bash
cd Backend
npm install
node server.js
```
The backend API will start at `http://localhost:3000`.

### 2. Start the React Frontend
Open a new terminal window:
```bash
cd my-first-react-app
npm install
npm run dev
```
Open the local URL shown in the terminal (usually `http://localhost:5173`) in your browser.

---

## 🛠️ Tech Stack

- **Frontend:** React 18, Vite, CSS3
- **Backend:** Node.js, Express.js, CORS, Crypto (SHA-256)
- **Storage:** Local JSON File Persistence (`students.json`, `users.json`)
