const express = require('express');
const bodyparser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
app.use(cors());
app.use(bodyparser.json());

const STUDENTS_FILE = path.join(__dirname, 'students.json');
const USERS_FILE = path.join(__dirname, 'users.json');

// Default Students Data
const defaultStudents = [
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
        skills: ["React", "Node.js", "Python", "SQL"]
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
        skills: ["HTML", "CSS", "JavaScript", "PostgreSQL"]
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
        skills: ["Java", "C++", "Data Structures"]
    }
];

// Active sessions in memory
const activeTokens = new Map();

// Password hashing helper
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// Users File Helpers
function readUsers() {
    if (!fs.existsSync(USERS_FILE)) {
        fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
        return [];
    }
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8'));
}

function writeUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Students File Helpers
function readStudents() {
    if (!fs.existsSync(STUDENTS_FILE)) {
        fs.writeFileSync(STUDENTS_FILE, JSON.stringify(defaultStudents, null, 2));
        return defaultStudents;
    }
    return JSON.parse(fs.readFileSync(STUDENTS_FILE, 'utf-8'));
}

function writeStudents(students) {
    fs.writeFileSync(STUDENTS_FILE, JSON.stringify(students, null, 2));
}

// Auth Middleware
function verifyUser(req, res, next) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.split(" ")[1];
        if (activeTokens.has(token)) {
            req.user = activeTokens.get(token);
            return next();
        }
    }
    return res.status(401).json({ error: "Unauthorized: Pehle Login ya Register karein!" });
}

// 1. REGISTER: New user sets their own username & password
app.post('/api/register', (req, res) => {
    const { fullName, username, password } = req.body;

    if (!fullName || !username || !password) {
        return res.status(400).json({ error: "Sabhi fields bharna zaroori hai." });
    }
    if (password.length < 4) {
        return res.status(400).json({ error: "Password kam se kam 4 characters ka hona chahiye." });
    }

    const users = readUsers();
    const cleanUsername = username.trim().toLowerCase();

    if (users.some(u => u.username === cleanUsername)) {
        return res.status(409).json({ error: "Ye username pehle se liya ja chuka hai, koi aur chunein." });
    }

    const newUser = {
        id: users.length + 1,
        fullName: fullName.trim(),
        username: cleanUsername,
        passwordHash: hashPassword(password)
    };

    users.push(newUser);
    writeUsers(users);

    const token = crypto.randomBytes(24).toString('hex');
    activeTokens.set(token, { username: newUser.username, fullName: newUser.fullName });

    res.status(201).json({
        token,
        user: { username: newUser.username, fullName: newUser.fullName }
    });
});

// 2. LOGIN: Existing user logs in
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: "Username aur password dono daalein." });
    }

    const users = readUsers();
    const cleanUsername = username.trim().toLowerCase();
    const foundUser = users.find(
        u => u.username === cleanUsername && u.passwordHash === hashPassword(password)
    );

    if (!foundUser) {
        return res.status(401).json({ error: "Galat username ya password!" });
    }

    const token = crypto.randomBytes(24).toString('hex');
    activeTokens.set(token, { username: foundUser.username, fullName: foundUser.fullName });

    res.json({
        token,
        user: { username: foundUser.username, fullName: foundUser.fullName }
    });
});

// GET all students
app.get('/students', (req, res) => {
    res.json(readStudents());
});

// POST add student (Protected)
app.post('/students', verifyUser, (req, res) => {
    const students = readStudents();
    const { rollNo, name, course, semester, email, phone, attendance, feeStatus, skills } = req.body;

    if (!name || !course) {
        return res.status(400).json({ error: "Name and Course are required" });
    }

    const nextId = students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1;
    const newStudent = {
        id: nextId,
        rollNo: rollNo ? rollNo.trim() : `STD-${100 + nextId}`,
        name: name.trim(),
        course: course.trim(),
        semester: semester ? semester.trim() : "1st Sem",
        email: email ? email.trim() : "",
        phone: phone ? phone.trim() : "",
        attendance: attendance !== undefined ? Number(attendance) : 85,
        feeStatus: feeStatus || "Paid",
        skills: Array.isArray(skills) ? skills : []
    };

    students.push(newStudent);
    writeStudents(students);
    res.status(201).json(newStudent);
});

// PUT update student (Protected)
app.put('/students/:id', verifyUser, (req, res) => {
    const students = readStudents();
    const id = parseInt(req.params.id);
    const index = students.findIndex(s => s.id === id);

    if (index === -1) {
        return res.status(404).json({ error: "Student not found" });
    }

    const updatedData = req.body;
    students[index] = {
        ...students[index],
        ...updatedData,
        id,
        attendance: updatedData.attendance !== undefined ? Number(updatedData.attendance) : students[index].attendance,
        skills: Array.isArray(updatedData.skills) ? updatedData.skills : students[index].skills
    };

    writeStudents(students);
    res.json(students[index]);
});

// DELETE student (Protected)
app.delete('/students/:id', verifyUser, (req, res) => {
    const students = readStudents();
    const id = parseInt(req.params.id);
    const filtered = students.filter(s => s.id !== id);

    if (filtered.length === students.length) {
        return res.status(404).json({ error: "Student not found" });
    }

    writeStudents(filtered);
    res.json({ message: "Student deleted successfully" });
});

app.listen(3000, () => {
    console.log("StudentHub Pro Backend running on http://localhost:3000");
});
