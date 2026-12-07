import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:3000/students";
const LOGIN_URL = "http://localhost:3000/api/login";
const REGISTER_URL = "http://localhost:3000/api/register";

const DEFAULT_STUDENTS = [
  {
    id: 1,
    rollNo: "BVOC-2026-01",
    name: "Rahul Sharma",
    course: "B.Voc Software Development",
    semester: "6th Sem",
    email: "rahul@example.com",
    phone: "+91 9876543210",
    attendance: 92,
    feeStatus: "Paid",
    skills: ["React", "Node.js", "Python", "SQL"],
  },
  {
    id: 2,
    rollNo: "BCA-2026-14",
    name: "Priya Verma",
    course: "BCA",
    semester: "4th Sem",
    email: "priya@example.com",
    phone: "+91 9823456789",
    attendance: 86,
    feeStatus: "Paid",
    skills: ["HTML", "CSS", "JavaScript", "PostgreSQL"],
  },
  {
    id: 3,
    rollNo: "BTECH-2026-08",
    name: "Aman Gupta",
    course: "B.Tech CSE",
    semester: "6th Sem",
    email: "aman@example.com",
    phone: "+91 9711223344",
    attendance: 71,
    feeStatus: "Pending",
    skills: ["Java", "C++", "Data Structures"],
  },
];

// LocalStorage Helpers (For Mobile / Live Cloud Hosting without Backend)
const getLocalStudents = () => {
  const saved = localStorage.getItem("studenthub_students");
  if (!saved) {
    localStorage.setItem("studenthub_students", JSON.stringify(DEFAULT_STUDENTS));
    return DEFAULT_STUDENTS;
  }
  return JSON.parse(saved);
};

const saveLocalStudents = (list) => {
  localStorage.setItem("studenthub_students", JSON.stringify(list));
};

const getLocalUsers = () => {
  return JSON.parse(localStorage.getItem("studenthub_users") || "[]");
};

const saveLocalUsers = (users) => {
  localStorage.setItem("studenthub_users", JSON.stringify(users));
};

function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOfflineMode, setIsOfflineMode] = useState(false);

  // Navigation & View Modes
  const [activeTab, setActiveTab] = useState("students");
  const [viewMode, setViewMode] = useState("grid");

  // Search, Filter, Sort & Pagination
  const [search, setSearch] = useState("");
  const [selectedCourse, setSelectedCourse] = useState("All");
  const [feeFilter, setFeeFilter] = useState("All");
  const [sortBy, setSortBy] = useState("id-asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // User Auth State
  const [token, setToken] = useState(localStorage.getItem("userToken") || "");
  const [currentUser, setCurrentUser] = useState(
    JSON.parse(localStorage.getItem("userInfo") || "null")
  );
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("register");
  const [authForm, setAuthForm] = useState({
    fullName: "",
    username: "",
    password: "",
    confirmPassword: "",
  });

  // Add/Edit Modal & Profile Drawer States
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [formData, setFormData] = useState({
    rollNo: "",
    name: "",
    course: "",
    semester: "1st Sem",
    email: "",
    phone: "",
    attendance: 85,
    feeStatus: "Paid",
    skills: "",
  });

  // Toast Notification
  const [toast, setToast] = useState(null);
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  // Smart Fetch: Tries Backend API first, falls back to Mobile/Browser Storage
  const fetchStudents = async () => {
    try {
      setLoading(true);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);

      const res = await fetch(API_URL, { signal: controller.signal });
      clearTimeout(timeoutId);

      if (!res.ok) throw new Error("API unavailable");
      const data = await res.json();
      setStudents(data);
      setIsOfflineMode(false);
    } catch {
      // Automatically switch to standalone browser/mobile storage
      setStudents(getLocalStudents());
      setIsOfflineMode(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  // Auth Handler (Supports both Backend & Standalone Mobile Mode)
  const handleAuthSubmit = async (e) => {
    e.preventDefault();

    if (authMode === "register" && authForm.password !== authForm.confirmPassword) {
      showToast("Password aur Confirm Password match nahi kar rahe!", "error");
      return;
    }

    if (isOfflineMode) {
      const users = getLocalUsers();
      const cleanUser = authForm.username.trim().toLowerCase();

      if (authMode === "register") {
        if (authForm.password.length < 4) {
          showToast("Password kam se kam 4 characters ka rakhein.", "error");
          return;
        }
        if (users.some((u) => u.username === cleanUser)) {
          showToast("Ye username pehle se exist karta hai!", "error");
          return;
        }
        const newUser = {
          fullName: authForm.fullName.trim(),
          username: cleanUser,
          password: authForm.password,
        };
        saveLocalUsers([...users, newUser]);

        const localToken = "local-session-" + Date.now();
        localStorage.setItem("userToken", localToken);
        localStorage.setItem("userInfo", JSON.stringify(newUser));
        setToken(localToken);
        setCurrentUser(newUser);
        setIsAuthModalOpen(false);
        setAuthForm({ fullName: "", username: "", password: "", confirmPassword: "" });
        showToast(`Welcome ${newUser.fullName}! Account create ho gaya.`);
      } else {
        const found = users.find(
          (u) => u.username === cleanUser && u.password === authForm.password
        );
        if (!found) {
          showToast("Galat username ya password!", "error");
          return;
        }
        const localToken = "local-session-" + Date.now();
        localStorage.setItem("userToken", localToken);
        localStorage.setItem("userInfo", JSON.stringify(found));
        setToken(localToken);
        setCurrentUser(found);
        setIsAuthModalOpen(false);
        setAuthForm({ fullName: "", username: "", password: "", confirmPassword: "" });
        showToast(`Welcome back, ${found.fullName}!`);
      }
      return;
    }

    // Backend API Auth
    try {
      const endpoint = authMode === "register" ? REGISTER_URL : LOGIN_URL;
      const bodyPayload =
        authMode === "register"
          ? {
              fullName: authForm.fullName,
              username: authForm.username,
              password: authForm.password,
            }
          : {
              username: authForm.username,
              password: authForm.password,
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");

      localStorage.setItem("userToken", data.token);
      localStorage.setItem("userInfo", JSON.stringify(data.user));
      setToken(data.token);
      setCurrentUser(data.user);
      setIsAuthModalOpen(false);
      setAuthForm({ fullName: "", username: "", password: "", confirmPassword: "" });

      showToast(
        authMode === "register"
          ? `Welcome ${data.user.fullName}! Aapka account ban gaya hai.`
          : `Welcome back, ${data.user.fullName}!`
      );
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("userToken");
    localStorage.removeItem("userInfo");
    setToken("");
    setCurrentUser(null);
    showToast("Aap logout ho gaye hain.", "info");
  };

  // Open Add Modal
  const openAddModal = () => {
    if (!token) {
      setAuthMode("register");
      setIsAuthModalOpen(true);
      showToast("Student add karne ke liye apna account banayein ya login karein.", "info");
      return;
    }
    setEditingStudent(null);
    setFormData({
      rollNo: "",
      name: "",
      course: "",
      semester: "1st Sem",
      email: "",
      phone: "",
      attendance: 85,
      feeStatus: "Paid",
      skills: "",
    });
    setIsFormModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (student, e) => {
    if (e) e.stopPropagation();
    if (!token) {
      setAuthMode("login");
      setIsAuthModalOpen(true);
      showToast("Record edit karne ke liye login karein.", "info");
      return;
    }
    setEditingStudent(student);
    setFormData({
      rollNo: student.rollNo || "",
      name: student.name,
      course: student.course,
      semester: student.semester || "1st Sem",
      email: student.email || "",
      phone: student.phone || "",
      attendance: student.attendance ?? 85,
      feeStatus: student.feeStatus || "Paid",
      skills: Array.isArray(student.skills) ? student.skills.join(", ") : "",
    });
    setIsFormModalOpen(true);
  };

  // Save Student (Add or Edit)
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    const skillsArray = formData.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      ...formData,
      attendance: Number(formData.attendance),
      skills: skillsArray,
    };

    if (isOfflineMode) {
      if (editingStudent) {
        const updatedList = students.map((s) =>
          s.id === editingStudent.id ? { ...s, ...payload, id: editingStudent.id } : s
        );
        setStudents(updatedList);
        saveLocalStudents(updatedList);
        if (selectedProfile?.id === editingStudent.id) {
          setSelectedProfile({ ...editingStudent, ...payload });
        }
        showToast(`${payload.name} ka record update ho gaya!`);
      } else {
        const nextId = students.length > 0 ? Math.max(...students.map((s) => s.id)) + 1 : 1;
        const newStudent = {
          ...payload,
          id: nextId,
          rollNo: payload.rollNo.trim() || `STD-${100 + nextId}`,
        };
        const updatedList = [...students, newStudent];
        setStudents(updatedList);
        saveLocalStudents(updatedList);
        showToast(`${newStudent.name} successfully add ho gaya!`);
      }
      setIsFormModalOpen(false);
      return;
    }

    try {
      const url = editingStudent ? `${API_URL}/${editingStudent.id}` : API_URL;
      const method = editingStudent ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.status === 401) {
        handleLogout();
        setIsAuthModalOpen(true);
        throw new Error("Session expire ho gaya, dobara login karein.");
      }
      if (!res.ok) throw new Error(data.error || "Operation failed");

      if (editingStudent) {
        setStudents(students.map((s) => (s.id === data.id ? data : s)));
        if (selectedProfile?.id === data.id) setSelectedProfile(data);
        showToast(`${data.name} ka record update ho gaya!`);
      } else {
        setStudents([...students, data]);
        showToast(`${data.name} successfully add ho gaya!`);
      }
      setIsFormModalOpen(false);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Delete Student
  const handleDelete = async (student, e) => {
    if (e) e.stopPropagation();
    if (!token) {
      setAuthMode("login");
      setIsAuthModalOpen(true);
      showToast("Record delete karne ke liye login karein.", "info");
      return;
    }
    if (!window.confirm(`Kya aap "${student.name}" ko permanently delete karna chahte hain?`)) {
      return;
    }

    if (isOfflineMode) {
      const updatedList = students.filter((s) => s.id !== student.id);
      setStudents(updatedList);
      saveLocalStudents(updatedList);
      if (selectedProfile?.id === student.id) setSelectedProfile(null);
      showToast(`${student.name} ko delete kar diya gaya.`, "info");
      return;
    }

    try {
      const res = await fetch(`${API_URL}/${student.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        handleLogout();
        setIsAuthModalOpen(true);
        throw new Error("Session expire ho gaya, dobara login karein.");
      }
      if (!res.ok) throw new Error("Delete failed");

      setStudents(students.filter((s) => s.id !== student.id));
      if (selectedProfile?.id === student.id) setSelectedProfile(null);
      showToast(`${student.name} ko delete kar diya gaya.`, "info");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Export CSV
  const exportToCSV = () => {
    if (filteredStudents.length === 0) {
      showToast("Export karne ke liye koi data nahi hai.", "error");
      return;
    }
    const headers = ["ID", "Roll No", "Name", "Course", "Semester", "Email", "Phone", "Attendance (%)", "Fee Status", "Skills"];
    const rows = filteredStudents.map((s) => [
      s.id,
      `"${s.rollNo || ""}"`,
      `"${s.name}"`,
      `"${s.course}"`,
      `"${s.semester || ""}"`,
      `"${s.email || ""}"`,
      `"${s.phone || ""}"`,
      s.attendance ?? 0,
      `"${s.feeStatus || "Paid"}"`,
      `"${(s.skills || []).join("; ")}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `StudentHub_Records_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV file successfully download ho gayi!");
  };

  // Filter, Search & Sort
  const courses = ["All", ...new Set(students.map((s) => s.course))];

  const filteredStudents = students
    .filter((s) => {
      const matchesCourse = selectedCourse === "All" || s.course === selectedCourse;
      const matchesFee = feeFilter === "All" || (s.feeStatus || "Paid") === feeFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        s.name.toLowerCase().includes(q) ||
        (s.rollNo && s.rollNo.toLowerCase().includes(q)) ||
        s.course.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (Array.isArray(s.skills) && s.skills.some((sk) => sk.toLowerCase().includes(q)));

      return matchesCourse && matchesFee && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      if (sortBy === "name-desc") return b.name.localeCompare(a.name);
      if (sortBy === "att-desc") return (b.attendance || 0) - (a.attendance || 0);
      return a.id - b.id;
    });

  // Pagination
  const totalPages = Math.ceil(filteredStudents.length / itemsPerPage) || 1;
  const paginatedStudents = filteredStudents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCourse, feeFilter, sortBy]);

  // Dashboard Metrics
  const avgAttendance =
    students.length > 0
      ? Math.round(students.reduce((acc, s) => acc + (Number(s.attendance) || 0), 0) / students.length)
      : 0;
  const pendingFeesCount = students.filter((s) => s.feeStatus === "Pending").length;

  return (
    <div className="app-wrapper">
      {/* Top Navbar */}
      <nav className="navbar">
        <div className="nav-brand">
          <span className="brand-icon">🎓</span>
          <span className="brand-text">
            StudentHub <span className="pro-badge">PRO</span>
          </span>
        </div>

        <div className="nav-links">
          <button
            className={`nav-btn ${activeTab === "dashboard" ? "active" : ""}`}
            onClick={() => setActiveTab("dashboard")}
          >
            📊 Dashboard
          </button>
          <button
            className={`nav-btn ${activeTab === "students" ? "active" : ""}`}
            onClick={() => setActiveTab("students")}
          >
            👨‍🎓 Students
          </button>

          {token && currentUser ? (
            <button className="auth-btn logged-in" onClick={handleLogout} title="Click to Logout">
              👤 {currentUser.fullName} (Logout)
            </button>
          ) : (
            <button
              className="auth-btn"
              onClick={() => {
                setAuthMode("register");
                setIsAuthModalOpen(true);
              }}
            >
              🔑 Login / Sign Up
            </button>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-container">
        <header className="hero-section">
          <div>
            <h1 className="hero-title">Student Management System</h1>
            <p className="hero-subtitle">
              Track academics, attendance, fees, and technical skills in one place
            </p>
          </div>
          <div className="hero-actions">
            <button className="btn-secondary" onClick={exportToCSV}>
              📥 Export CSV
            </button>
            <button className="btn-primary" onClick={openAddModal}>
              + Add Student
            </button>
          </div>
        </header>

        {/* Dashboard Analytics View */}
        {activeTab === "dashboard" && (
          <section className="dashboard-grid">
            <div className="dash-card">
              <h3>Total Students</h3>
              <p className="dash-big-num">{students.length}</p>
              <span className="dash-hint">Across {courses.length - 1} courses</span>
            </div>
            <div className="dash-card">
              <h3>Average Attendance</h3>
              <p className="dash-big-num" style={{ color: avgAttendance >= 75 ? "#16a34a" : "#dc2626" }}>
                {avgAttendance}%
              </p>
              <span className="dash-hint">Target threshold: 75%</span>
            </div>
            <div className="dash-card">
              <h3>Pending Fee Cases</h3>
              <p className="dash-big-num" style={{ color: pendingFeesCount > 0 ? "#d97706" : "#16a34a" }}>
                {pendingFeesCount}
              </p>
              <span className="dash-hint">Students with dues</span>
            </div>
            <div className="dash-card">
              <h3>Unique Skills</h3>
              <p className="dash-big-num">
                {new Set(students.flatMap((s) => s.skills || [])).size}
              </p>
              <span className="dash-hint">Verified student skills</span>
            </div>
          </section>
        )}

        {/* Students Directory Section */}
        <section className="content-card">
          <div className="toolbar">
            <div>
              <h2 className="section-title">Students Directory</h2>
              <p className="section-subtitle">
                Showing {paginatedStudents.length} of {filteredStudents.length} records
              </p>
            </div>

            <div className="controls">
              <div className="view-toggle">
                <button
                  className={viewMode === "grid" ? "active" : ""}
                  onClick={() => setViewMode("grid")}
                >
                  ⊞ Cards
                </button>
                <button
                  className={viewMode === "table" ? "active" : ""}
                  onClick={() => setViewMode("table")}
                >
                  ☰ Table
                </button>
              </div>

              <select className="filter-select" value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)}>
                {courses.map((c) => (
                  <option key={c} value={c}>{c === "All" ? "All Courses" : c}</option>
                ))}
              </select>

              <select className="filter-select" value={feeFilter} onChange={(e) => setFeeFilter(e.target.value)}>
                <option value="All">All Fees</option>
                <option value="Paid">Paid</option>
                <option value="Pending">Pending</option>
              </select>

              <select className="filter-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="id-asc">Sort: ID</option>
                <option value="name-asc">Name (A–Z)</option>
                <option value="name-desc">Name (Z–A)</option>
                <option value="att-desc">Highest Attendance</option>
              </select>

              <div className="search-box">
                <span>🔍</span>
                <input
                  type="text"
                  placeholder="Search name, roll no, skill..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && <button className="clear-search" onClick={() => setSearch("")}>✕</button>}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading student records...</div>
          ) : paginatedStudents.length === 0 ? (
            <div className="empty-state">
              <p>Koi matching student record nahi mila.</p>
              <button className="btn-secondary" onClick={() => { setSearch(""); setSelectedCourse("All"); setFeeFilter("All"); }}>
                Reset Filters
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="students-grid">
              {paginatedStudents.map((student) => (
                <div className="student-card" key={student.id} onClick={() => setSelectedProfile(student)}>
                  <div className="card-top">
                    <span className="id-pill">{student.rollNo || `#${student.id}`}</span>
                    <div className="card-actions">
                      <button className="icon-btn edit" onClick={(e) => openEditModal(student, e)}>✏️ Edit</button>
                      <button className="icon-btn delete" onClick={(e) => handleDelete(student, e)}>🗑️</button>
                    </div>
                  </div>

                  <div className="avatar-circle">{student.name.charAt(0).toUpperCase()}</div>
                  <h3 className="student-name">{student.name}</h3>
                  <p className="student-course">{student.course} • {student.semester || "1st Sem"}</p>

                  <div className="meta-pills">
                    <span className={`att-pill ${(student.attendance ?? 0) >= 75 ? "good" : "low"}`}>
                      📊 {student.attendance ?? 0}% Att.
                    </span>
                    <span className={`fee-pill ${student.feeStatus === "Pending" ? "pending" : "paid"}`}>
                      💳 {student.feeStatus || "Paid"}
                    </span>
                  </div>

                  <div className="skills-section">
                    <div className="skills-tags">
                      {Array.isArray(student.skills) && student.skills.length > 0 ? (
                        student.skills.map((skill, idx) => (
                          <span className="skill-tag" key={idx}>{skill}</span>
                        ))
                      ) : (
                        <span className="no-skills">No skills listed</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="table-responsive">
              <table className="students-table">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Student Name</th>
                    <th>Course & Sem</th>
                    <th>Attendance</th>
                    <th>Fee Status</th>
                    <th>Skills</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedStudents.map((student) => (
                    <tr key={student.id} onClick={() => setSelectedProfile(student)}>
                      <td><strong>{student.rollNo || `#${student.id}`}</strong></td>
                      <td>
                        <div className="table-name-cell">
                          <span className="mini-avatar">{student.name.charAt(0)}</span>
                          <div>
                            <div>{student.name}</div>
                            <small style={{ color: "#64748b" }}>{student.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>{student.course} <small>({student.semester || "1st Sem"})</small></td>
                      <td>
                        <span className={`att-pill ${(student.attendance ?? 0) >= 75 ? "good" : "low"}`}>
                          {student.attendance ?? 0}%
                        </span>
                      </td>
                      <td>
                        <span className={`fee-pill ${student.feeStatus === "Pending" ? "pending" : "paid"}`}>
                          {student.feeStatus || "Paid"}
                        </span>
                      </td>
                      <td>
                        <div className="table-skills">
                          {(student.skills || []).slice(0, 3).map((sk, i) => (
                            <span className="skill-tag" key={i}>{sk}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="card-actions">
                          <button className="icon-btn edit" onClick={(e) => openEditModal(student, e)}>✏️</button>
                          <button className="icon-btn delete" onClick={(e) => handleDelete(student, e)}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="pagination">
              <button disabled={currentPage === 1} onClick={() => setCurrentPage((p) => p - 1)}>
                ← Prev
              </button>
              <span>Page <strong>{currentPage}</strong> of <strong>{totalPages}</strong></span>
              <button disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                Next →
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Student Profile Drawer */}
      {selectedProfile && (
        <div className="modal-overlay" onClick={() => setSelectedProfile(null)}>
          <div className="profile-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Student Profile</h2>
              <button className="close-btn" onClick={() => setSelectedProfile(null)}>✕</button>
            </div>

            <div className="drawer-body">
              <div className="avatar-circle large">{selectedProfile.name.charAt(0)}</div>
              <h3>{selectedProfile.name}</h3>
              <p className="student-course">{selectedProfile.course}</p>

              <div className="detail-list">
                <div><span>Roll Number:</span> <strong>{selectedProfile.rollNo || `ID #${selectedProfile.id}`}</strong></div>
                <div><span>Semester:</span> <strong>{selectedProfile.semester || "1st Sem"}</strong></div>
                <div><span>Email:</span> <strong>{selectedProfile.email || "N/A"}</strong></div>
                <div><span>Phone:</span> <strong>{selectedProfile.phone || "N/A"}</strong></div>
                <div><span>Attendance:</span> <strong>{selectedProfile.attendance ?? 0}%</strong></div>
                <div>
                  <span>Fee Status:</span>
                  <span className={`fee-pill ${selectedProfile.feeStatus === "Pending" ? "pending" : "paid"}`}>
                    {selectedProfile.feeStatus || "Paid"}
                  </span>
                </div>
              </div>

              <div className="skills-section" style={{ textAlign: "left" }}>
                <span className="skills-label">Technical Skills</span>
                <div className="skills-tags" style={{ justifyContent: "flex-start" }}>
                  {(selectedProfile.skills || []).map((sk, i) => (
                    <span className="skill-tag" key={i}>{sk}</span>
                  ))}
                </div>
              </div>

              <div className="drawer-actions">
                <button className="btn-primary" onClick={() => { setSelectedProfile(null); openEditModal(selectedProfile); }}>
                  ✏️ Edit Profile
                </button>
                <button className="btn-secondary" onClick={() => setSelectedProfile(null)}>Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {isFormModalOpen && (
        <div className="modal-overlay" onClick={() => setIsFormModalOpen(false)}>
          <div className="modal-box wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingStudent ? "Edit Student Record" : "Add New Student"}</h2>
              <button className="close-btn" onClick={() => setIsFormModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleFormSubmit} className="modal-form grid-form">
              <div className="form-group">
                <label>Full Name *</label>
                <input type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Roll Number</label>
                <input type="text" placeholder="e.g., BVOC-2026-05" value={formData.rollNo} onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Course *</label>
                <input type="text" required placeholder="e.g., B.Voc Software Development" value={formData.course} onChange={(e) => setFormData({ ...formData, course: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Semester</label>
                <input type="text" placeholder="e.g., 6th Sem" value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Email</label>
                <input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Phone Number</label>
                <input type="text" placeholder="+91 9876543210" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Attendance (%)</label>
                <input type="number" min="0" max="100" value={formData.attendance} onChange={(e) => setFormData({ ...formData, attendance: e.target.value })} />
              </div>

              <div className="form-group">
                <label>Fee Status</label>
                <select value={formData.feeStatus} onChange={(e) => setFormData({ ...formData, feeStatus: e.target.value })}>
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className="form-group full-width">
                <label>Skills (comma se alag karein)</label>
                <input type="text" placeholder="React, Node.js, Python, SQL" value={formData.skills} onChange={(e) => setFormData({ ...formData, skills: e.target.value })} />
              </div>

              <div className="modal-footer full-width">
                <button type="button" className="btn-secondary" onClick={() => setIsFormModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editingStudent ? "Save Changes" : "Add Student"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Self-Registration & Login Modal */}
      {isAuthModalOpen && (
        <div className="modal-overlay" onClick={() => setIsAuthModalOpen(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{authMode === "register" ? "Create Your Account" : "Welcome Back"}</h2>
              <button className="close-btn" onClick={() => setIsAuthModalOpen(false)}>✕</button>
            </div>

            <div className="view-toggle" style={{ marginBottom: "16px", width: "100%" }}>
              <button
                type="button"
                style={{ flex: 1 }}
                className={authMode === "register" ? "active" : ""}
                onClick={() => setAuthMode("register")}
              >
                New User (Sign Up)
              </button>
              <button
                type="button"
                style={{ flex: 1 }}
                className={authMode === "login" ? "active" : ""}
                onClick={() => setAuthMode("login")}
              >
                Existing User (Login)
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="modal-form">
              {authMode === "register" && (
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Apna naam likhein"
                    value={authForm.fullName}
                    onChange={(e) => setAuthForm({ ...authForm, fullName: e.target.value })}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Username *</label>
                <input
                  type="text"
                  required
                  placeholder="Apna unique username set karein"
                  value={authForm.username}
                  onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Password *</label>
                <input
                  type="password"
                  required
                  placeholder="Password enter karein"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                />
              </div>

              {authMode === "register" && (
                <div className="form-group">
                  <label>Confirm Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Password dobara enter karein"
                    value={authForm.confirmPassword}
                    onChange={(e) => setAuthForm({ ...authForm, confirmPassword: e.target.value })}
                  />
                </div>
              )}

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setIsAuthModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {authMode === "register" ? "Create Account & Login" : "Login"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
    </div>
  );
}

export default App;
