/**
 * THE ARCHITECT'S SEAL: QUADRA
 * Shared Persistent Registry Store (Classes, Students, Admin Privileges)
 * ----------------------------------------------------------------------
 * Backed by localStorage so Teacher/Admin-created classes and unique access
 * codes are immediately available to Students on the Registration Terminal,
 * and Student mastery telemetry syncs live back to the Teacher Roster.
 */

window.Quadra = window.Quadra || {};

window.Quadra.RegistryStore = class RegistryStore {
  constructor() {
    this.STORAGE_KEY = "quadra_guild_registry_v1";
    this.data = this._load();
    this.activeSession = null; // { isDemo, studentRecord, classRecord }
  }

  _defaultData() {
    const nowIso = new Date().toISOString();
    return {
      admin: {
        teacherName: "Master Vero",
        passcode: "QUADRA2026",
        allowDemoBypass: true
      },
      classes: [
        {
          id: "cls_default_g9",
          code: "QDR-G9A",
          className: "Grade 9 — Archimedes",
          edpCode: "EDP-9041",
          schedule: "MWF 8:00 AM – 9:00 AM",
          subject: "Mathematics 9 (Q2: Quadrilaterals)",
          teacherName: "Master Vero",
          isOpen: true,
          createdAt: nowIso
        }
      ],
      students: []
    };
  }

  _load() {
    try {
      const raw = window.localStorage.getItem(this.STORAGE_KEY);
      if (!raw) {
        const seed = this._defaultData();
        this._saveRaw(seed);
        return seed;
      }
      const parsed = JSON.parse(raw);
      const fallback = this._defaultData();
      return {
        admin: { ...fallback.admin, ...(parsed.admin || {}) },
        classes: Array.isArray(parsed.classes) ? parsed.classes : fallback.classes,
        students: Array.isArray(parsed.students) ? parsed.students : []
      };
    } catch (_) {
      return this._defaultData();
    }
  }

  _saveRaw(obj) {
    try {
      window.localStorage.setItem(this.STORAGE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  save() {
    this._saveRaw(this.data);
  }

  // ==================== ADMIN AUTH & PRIVILEGES ====================

  getAdminConfig() {
    return { ...this.data.admin };
  }

  verifyPasscode(input) {
    const clean = String(input || "").trim();
    return clean.length > 0 && clean.toUpperCase() === String(this.data.admin.passcode || "").trim().toUpperCase();
  }

  updateAdminConfig({ teacherName, passcode, allowDemoBypass }) {
    if (typeof teacherName === "string" && teacherName.trim()) {
      this.data.admin.teacherName = teacherName.trim();
    }
    if (typeof passcode === "string" && passcode.trim().length >= 4) {
      this.data.admin.passcode = passcode.trim().toUpperCase();
    }
    if (typeof allowDemoBypass === "boolean") {
      this.data.admin.allowDemoBypass = allowDemoBypass;
    }
    this.save();
    return this.getAdminConfig();
  }

  // ==================== CLASS MANAGEMENT ====================

  getClasses() {
    return this.data.classes.slice();
  }

  normalizeCode(code) {
    return String(code || "")
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, "")
      .trim();
  }

  generateUniqueCode(prefix = "QDR") {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (let attempt = 0; attempt < 50; attempt++) {
      let suffix = "";
      for (let i = 0; i < 4; i++) {
        suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
      }
      const candidate = `${prefix}-${suffix}`;
      if (!this.findClassByCode(candidate)) {
        return candidate;
      }
    }
    return `${prefix}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  findClassByCode(code) {
    const norm = this.normalizeCode(code);
    if (!norm) return null;
    return this.data.classes.find((c) => this.normalizeCode(c.code) === norm) || null;
  }

  findClassById(id) {
    return this.data.classes.find((c) => c.id === id) || null;
  }

  createClass({ className, edpCode, schedule, subject, teacherName, code }) {
    const cleanName = String(className || "").trim();
    const cleanEdp = String(edpCode || "").trim();
    const cleanSched = String(schedule || "").trim();
    const cleanSubj = String(subject || "Mathematics 9 (Q2: Quadrilaterals)").trim();
    const cleanTeacher = String(teacherName || this.data.admin.teacherName || "Instructor").trim();
    const cleanCode = this.normalizeCode(code) || this.generateUniqueCode("QDR");

    if (!cleanName) return { ok: false, error: "Class / Section name is required." };
    if (!cleanEdp) return { ok: false, error: "EDP Code is required." };
    if (!cleanSched) return { ok: false, error: "Class Schedule is required." };
    if (cleanCode.length < 4) return { ok: false, error: "Class Code must be at least 4 characters." };
    if (this.findClassByCode(cleanCode)) {
      return { ok: false, error: `Class Code "${cleanCode}" already exists. Choose or generate a unique code.` };
    }

    const record = {
      id: `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      code: cleanCode,
      className: cleanName,
      edpCode: cleanEdp,
      schedule: cleanSched,
      subject: cleanSubj,
      teacherName: cleanTeacher,
      isOpen: true,
      createdAt: new Date().toISOString()
    };

    this.data.classes.unshift(record);
    this.save();
    return { ok: true, classRecord: record };
  }

  toggleClassOpen(classId) {
    const cls = this.findClassById(classId);
    if (!cls) return null;
    cls.isOpen = !cls.isOpen;
    this.save();
    return cls;
  }

  deleteClass(classId) {
    const idx = this.data.classes.findIndex((c) => c.id === classId);
    if (idx < 0) return false;
    this.data.classes.splice(idx, 1);
    this.data.students = this.data.students.filter((s) => s.classId !== classId);
    this.save();
    return true;
  }

  // ==================== STUDENT REGISTRATION & ROSTER ====================

  getStudentsByClassId(classId) {
    return this.data.students.filter((s) => s.classId === classId);
  }

  getAllStudents() {
    return this.data.students.slice();
  }

  registerStudent({
    studentId,
    fullName,
    section,
    email,
    edpCode,
    schedule,
    subject,
    instructor,
    classCode
  }) {
    const cleanId = String(studentId || "").trim();
    const cleanName = String(fullName || "").trim();
    const cleanSection = String(section || "").trim();
    const cleanEdp = String(edpCode || "").trim();
    const cleanSched = String(schedule || "").trim();
    const normCode = this.normalizeCode(classCode);

    if (!cleanId) return { ok: false, error: "Student ID is required." };
    if (!cleanName) return { ok: false, error: "Student Full Name is required." };
    if (!cleanSection) return { ok: false, error: "Grade & Section is required." };
    if (!cleanEdp) return { ok: false, error: "EDP Code is required." };
    if (!cleanSched) return { ok: false, error: "Class Schedule is required." };
    if (!normCode) return { ok: false, error: "Please enter the Class Code provided by your teacher." };

    const cls = this.findClassByCode(normCode);
    if (!cls) {
      return {
        ok: false,
        error: `Class Code "${normCode}" was not found. Ask your teacher for an active Class Code.`
      };
    }
    if (!cls.isOpen) {
      return {
        ok: false,
        error: `Enrollment for "${cls.className}" (${cls.code}) is currently closed by the instructor.`
      };
    }

    // Re-use / update existing student entry if same Student ID joins same class again
    let existing = this.data.students.find(
      (s) => s.classId === cls.id && s.studentId.toLowerCase() === cleanId.toLowerCase()
    );

    if (existing) {
      existing.fullName = cleanName;
      existing.section = cleanSection;
      existing.email = String(email || "").trim();
      existing.edpCode = cleanEdp;
      existing.schedule = cleanSched;
      existing.subject = String(subject || cls.subject).trim();
      existing.instructor = String(instructor || cls.teacherName).trim();
      existing.lastActiveAt = new Date().toISOString();
    } else {
      existing = {
        id: `stu_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        studentId: cleanId,
        fullName: cleanName,
        section: cleanSection,
        email: String(email || "").trim(),
        edpCode: cleanEdp,
        schedule: cleanSched,
        subject: String(subject || cls.subject).trim(),
        instructor: String(instructor || cls.teacherName).trim(),
        classId: cls.id,
        classCode: cls.code,
        registeredAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        completedStages: [],
        overallMastery: null,
        timeSpentSec: 0,
        status: "In Progress"
      };
      this.data.students.unshift(existing);
    }

    this.save();
    this.activeSession = {
      isDemo: false,
      studentRecord: existing,
      classRecord: cls
    };
    return { ok: true, studentRecord: existing, classRecord: cls };
  }

  startDemoSession() {
    this.activeSession = {
      isDemo: true,
      studentRecord: {
        id: "demo_session",
        studentId: "DEMO-000",
        fullName: "Demo Student (Ren)",
        section: "Grade 9 — Sandbox Preview",
        edpCode: "DEMO-EDP",
        schedule: "Open Practice",
        classCode: "DEMO"
      },
      classRecord: null
    };
    return this.activeSession;
  }

  getActiveSession() {
    return this.activeSession;
  }

  updateActiveStudentTelemetry({ completedStages, overallMastery, timeSpentSec, completed }) {
    if (!this.activeSession || this.activeSession.isDemo || !this.activeSession.studentRecord) {
      return;
    }
    const stu = this.data.students.find((s) => s.id === this.activeSession.studentRecord.id);
    if (!stu) return;

    if (Array.isArray(completedStages)) {
      stu.completedStages = Array.from(new Set(completedStages));
    }
    if (typeof overallMastery === "number") {
      stu.overallMastery = overallMastery;
    }
    if (typeof timeSpentSec === "number") {
      stu.timeSpentSec = Math.max(stu.timeSpentSec || 0, Math.round(timeSpentSec));
    }
    if (completed) {
      stu.status = "Certified";
    } else if (stu.completedStages.length > 0 && stu.status !== "Certified") {
      stu.status = "Active";
    }
    stu.lastActiveAt = new Date().toISOString();
    this.activeSession.studentRecord = stu;
    this.save();
  }

  removeStudent(studentRecordId) {
    const before = this.data.students.length;
    this.data.students = this.data.students.filter((s) => s.id !== studentRecordId);
    if (this.data.students.length !== before) {
      this.save();
      return true;
    }
    return false;
  }

  exportClassCSV(classId) {
    const cls = this.findClassById(classId);
    if (!cls) return null;
    const rows = this.getStudentsByClassId(classId);
    const esc = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;

    const headers = [
      "Class Code",
      "Class Name",
      "Class EDP Code",
      "Class Schedule",
      "Student ID",
      "Full Name",
      "Section",
      "Student EDP Code",
      "Student Schedule",
      "Email",
      "Status",
      "Stages Completed",
      "Overall Mastery (%)",
      "Time Spent (sec)",
      "Registered At"
    ];

    const lines = [headers.map(esc).join(",")];
    rows.forEach((s) => {
      lines.push(
        [
          cls.code,
          cls.className,
          cls.edpCode,
          cls.schedule,
          s.studentId,
          s.fullName,
          s.section,
          s.edpCode,
          s.schedule,
          s.email || "",
          s.status || "In Progress",
          (s.completedStages || []).length,
          s.overallMastery != null ? s.overallMastery : "",
          s.timeSpentSec || 0,
          s.registeredAt || ""
        ]
          .map(esc)
          .join(",")
      );
    });

    return {
      filename: `Quadra_Roster_${cls.code}_${cls.edpCode.replace(/[^A-Za-z0-9_-]/g, "")}.csv`,
      csv: lines.join("\r\n")
    };
  }
};
