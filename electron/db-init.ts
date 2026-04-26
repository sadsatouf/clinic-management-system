import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

export function initDatabase(dbPath: string): void {
  console.log('[DB] Initializing database at:', dbPath)

  const dir = path.dirname(dbPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  // Pre-update backup for existing databases
  if (fs.existsSync(dbPath)) {
    const backupPath = dbPath + `.pre-update-${Date.now()}`
    try {
      fs.copyFileSync(dbPath, backupPath)
      console.log(`[DB] Pre-migration backup: ${backupPath}`)
    } catch (err) {
      console.warn('[DB] Could not create backup:', err)
    }
  }

  const db = new Database(dbPath)

  try {
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')

    // Create migrations table
    db.exec(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id        INTEGER PRIMARY KEY AUTOINCREMENT,
        name      TEXT UNIQUE NOT NULL,
        appliedAt TEXT NOT NULL DEFAULT (datetime('now'))
      )
    `)

    // Get applied migrations
    const applied = new Set(
      (db.prepare('SELECT name FROM _migrations').all() as any[]).map(r => r.name)
    )

    // Run pending migrations
    for (const migration of MIGRATIONS) {
      if (!applied.has(migration.name)) {
        console.log('[DB] Applying:', migration.name)
        db.transaction(() => {
          db.exec(migration.sql)
          db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(migration.name)
        })()
        console.log('[DB] Applied:', migration.name)
      }
    }

    console.log('[DB] All migrations up to date')
  } finally {
    db.close()
  }
}

// ════════════════════════════════════════════════════════════
// MIGRATIONS — NEVER modify existing. Only ADD new ones.
// ════════════════════════════════════════════════════════════

const MIGRATIONS = [
  {
    name: '001_initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS Clinic (
        id              TEXT PRIMARY KEY,
        name            TEXT NOT NULL,
        nameAr          TEXT NOT NULL,
        slug            TEXT NOT NULL UNIQUE,
        logo            TEXT,
        address         TEXT,
        addressAr       TEXT,
        phone           TEXT,
        email           TEXT,
        licenseNumber   TEXT,
        website         TEXT,
        defaultCurrency TEXT NOT NULL DEFAULT 'SAR',
        taxRate         REAL NOT NULL DEFAULT 15,
        timezone        TEXT NOT NULL DEFAULT 'Asia/Riyadh',
        settings        TEXT DEFAULT '{}',
        isActive        INTEGER NOT NULL DEFAULT 1,
        createdAt       TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt       TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS User (
        id          TEXT PRIMARY KEY,
        email       TEXT NOT NULL UNIQUE,
        password    TEXT NOT NULL,
        name        TEXT NOT NULL,
        nameAr      TEXT NOT NULL,
        role        TEXT NOT NULL DEFAULT 'DOCTOR',
        phone       TEXT,
        avatar      TEXT,
        clinicId    TEXT NOT NULL REFERENCES Clinic(id),
        isActive    INTEGER NOT NULL DEFAULT 1,
        lastLoginAt TEXT,
        createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt   TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_user_clinicId ON User(clinicId);
      CREATE INDEX IF NOT EXISTS idx_user_email    ON User(email);
      CREATE INDEX IF NOT EXISTS idx_user_role     ON User(role);

      CREATE TABLE IF NOT EXISTS Staff (
        id                TEXT PRIMARY KEY,
        userId            TEXT NOT NULL UNIQUE REFERENCES User(id),
        clinicId          TEXT NOT NULL REFERENCES Clinic(id),
        specialization    TEXT,
        specializationAr  TEXT,
        workingHours      TEXT DEFAULT '{}',
        bio               TEXT,
        bioAr             TEXT,
        yearsOfExperience INTEGER,
        consultationFee   REAL,
        currency          TEXT NOT NULL DEFAULT 'SAR',
        rating            REAL NOT NULL DEFAULT 0,
        totalRatings      INTEGER NOT NULL DEFAULT 0,
        isOnLeave         INTEGER NOT NULL DEFAULT 0,
        leaveUntil        TEXT,
        createdAt         TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt         TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_staff_clinicId ON Staff(clinicId);
      CREATE INDEX IF NOT EXISTS idx_staff_userId   ON Staff(userId);

      CREATE TABLE IF NOT EXISTS Patient (
        id                       TEXT PRIMARY KEY,
        clinicId                 TEXT NOT NULL REFERENCES Clinic(id),
        name                     TEXT NOT NULL,
        nameAr                   TEXT NOT NULL DEFAULT '',
        dob                      TEXT,
        gender                   TEXT,
        phone                    TEXT NOT NULL,
        email                    TEXT,
        nationalId               TEXT,
        bloodType                TEXT,
        allergiesJson            TEXT NOT NULL DEFAULT '[]',
        chronicConditionsJson    TEXT NOT NULL DEFAULT '[]',
        emergencyContactName     TEXT,
        emergencyContactPhone    TEXT,
        emergencyContactRelation TEXT,
        notes                    TEXT,
        avatar                   TEXT,
        isActive                 INTEGER NOT NULL DEFAULT 1,
        deletedAt                TEXT,
        registeredAt             TEXT NOT NULL DEFAULT (datetime('now')),
        createdAt                TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt                TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_patient_clinicId  ON Patient(clinicId);
      CREATE INDEX IF NOT EXISTS idx_patient_phone     ON Patient(phone);
      CREATE INDEX IF NOT EXISTS idx_patient_name      ON Patient(name);
      CREATE INDEX IF NOT EXISTS idx_patient_deletedAt ON Patient(deletedAt);

      CREATE TABLE IF NOT EXISTS InsuranceInfo (
        id                 TEXT PRIMARY KEY,
        patientId          TEXT NOT NULL REFERENCES Patient(id),
        clinicId           TEXT NOT NULL REFERENCES Clinic(id),
        provider           TEXT NOT NULL,
        providerAr         TEXT,
        policyNumber       TEXT NOT NULL,
        coverageType       TEXT,
        coveragePercentage REAL NOT NULL DEFAULT 0,
        validFrom          TEXT,
        validUntil         TEXT,
        isActive           INTEGER NOT NULL DEFAULT 1,
        createdAt          TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt          TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_insurance_patientId ON InsuranceInfo(patientId);
      CREATE INDEX IF NOT EXISTS idx_insurance_clinicId  ON InsuranceInfo(clinicId);

      CREATE TABLE IF NOT EXISTS Appointment (
        id                 TEXT PRIMARY KEY,
        clinicId           TEXT NOT NULL REFERENCES Clinic(id),
        patientId          TEXT NOT NULL REFERENCES Patient(id),
        doctorId           TEXT NOT NULL REFERENCES Staff(id),
        scheduledAt        TEXT NOT NULL,
        duration           INTEGER NOT NULL DEFAULT 30,
        status             TEXT NOT NULL DEFAULT 'PENDING',
        type               TEXT NOT NULL DEFAULT 'CONSULTATION',
        chiefComplaint     TEXT,
        chiefComplaintAr   TEXT,
        notes              TEXT,
        internalNotes      TEXT,
        referenceNumber    TEXT NOT NULL UNIQUE,
        reminderSentAt     TEXT,
        confirmedAt        TEXT,
        startedAt          TEXT,
        completedAt        TEXT,
        cancelledAt        TEXT,
        cancellationReason TEXT,
        isPortalBooking    INTEGER NOT NULL DEFAULT 0,
        deletedAt          TEXT,
        createdById        TEXT REFERENCES User(id),
        createdAt          TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt          TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_appt_clinicId    ON Appointment(clinicId);
      CREATE INDEX IF NOT EXISTS idx_appt_patientId   ON Appointment(patientId);
      CREATE INDEX IF NOT EXISTS idx_appt_doctorId    ON Appointment(doctorId);
      CREATE INDEX IF NOT EXISTS idx_appt_scheduledAt ON Appointment(scheduledAt);
      CREATE INDEX IF NOT EXISTS idx_appt_status      ON Appointment(status);
      CREATE INDEX IF NOT EXISTS idx_appt_deletedAt   ON Appointment(deletedAt);

      CREATE TABLE IF NOT EXISTS MedicalRecord (
        id                      TEXT PRIMARY KEY,
        clinicId                TEXT NOT NULL REFERENCES Clinic(id),
        patientId               TEXT NOT NULL REFERENCES Patient(id),
        appointmentId           TEXT UNIQUE REFERENCES Appointment(id),
        doctorId                TEXT NOT NULL REFERENCES Staff(id),
        vitals                  TEXT DEFAULT '{}',
        chiefComplaint          TEXT,
        chiefComplaintAr        TEXT,
        historyOfPresentIllness TEXT,
        reviewOfSystems         TEXT DEFAULT '{}',
        diagnoses               TEXT DEFAULT '[]',
        clinicalNotes           TEXT,
        proceduresJson          TEXT NOT NULL DEFAULT '[]',
        referralsJson           TEXT NOT NULL DEFAULT '[]',
        followUpDate            TEXT,
        followUpNotes           TEXT,
        homeCareInstructions    TEXT,
        homeCareInstructionsAr  TEXT,
        sickLeaveDays           INTEGER,
        sickLeaveFrom           TEXT,
        sickLeaveTo             TEXT,
        deletedAt               TEXT,
        createdAt               TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt               TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_record_clinicId  ON MedicalRecord(clinicId);
      CREATE INDEX IF NOT EXISTS idx_record_patientId ON MedicalRecord(patientId);
      CREATE INDEX IF NOT EXISTS idx_record_doctorId  ON MedicalRecord(doctorId);

      CREATE TABLE IF NOT EXISTS Prescription (
        id              TEXT PRIMARY KEY,
        medicalRecordId TEXT NOT NULL UNIQUE REFERENCES MedicalRecord(id),
        clinicId        TEXT NOT NULL REFERENCES Clinic(id),
        patientId       TEXT NOT NULL REFERENCES Patient(id),
        medications     TEXT NOT NULL DEFAULT '[]',
        issuedAt        TEXT NOT NULL DEFAULT (datetime('now')),
        dispensedAt     TEXT,
        referenceNumber TEXT NOT NULL UNIQUE,
        createdAt       TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt       TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_rx_clinicId  ON Prescription(clinicId);
      CREATE INDEX IF NOT EXISTS idx_rx_patientId ON Prescription(patientId);

      CREATE TABLE IF NOT EXISTS Invoice (
        id                    TEXT PRIMARY KEY,
        clinicId              TEXT NOT NULL REFERENCES Clinic(id),
        patientId             TEXT NOT NULL REFERENCES Patient(id),
        appointmentId         TEXT REFERENCES Appointment(id),
        doctorId              TEXT,
        status                TEXT NOT NULL DEFAULT 'DRAFT',
        referenceNumber       TEXT NOT NULL UNIQUE,
        lineItems             TEXT NOT NULL DEFAULT '[]',
        subtotal              REAL NOT NULL DEFAULT 0,
        discountType          TEXT,
        discountValue         REAL DEFAULT 0,
        discountAmount        REAL NOT NULL DEFAULT 0,
        taxRate               REAL NOT NULL DEFAULT 15,
        taxAmount             REAL NOT NULL DEFAULT 0,
        insuranceCoverage     REAL DEFAULT 0,
        insuranceAmount       REAL NOT NULL DEFAULT 0,
        total                 REAL NOT NULL DEFAULT 0,
        currency              TEXT NOT NULL DEFAULT 'SAR',
        notes                 TEXT,
        notesAr               TEXT,
        dueDate               TEXT,
        sentAt                TEXT,
        paidAt                TEXT,
        createdById           TEXT REFERENCES User(id),
        createdAt             TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt             TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_invoice_clinicId  ON Invoice(clinicId);
      CREATE INDEX IF NOT EXISTS idx_invoice_patientId ON Invoice(patientId);
      CREATE INDEX IF NOT EXISTS idx_invoice_status    ON Invoice(status);

      CREATE TABLE IF NOT EXISTS Payment (
        id            TEXT PRIMARY KEY,
        invoiceId     TEXT NOT NULL REFERENCES Invoice(id),
        clinicId      TEXT NOT NULL REFERENCES Clinic(id),
        amount        REAL NOT NULL,
        currency      TEXT NOT NULL DEFAULT 'SAR',
        method        TEXT NOT NULL DEFAULT 'CASH',
        reference     TEXT,
        notes         TEXT,
        collectedById TEXT REFERENCES User(id),
        paidAt        TEXT NOT NULL DEFAULT (datetime('now')),
        createdAt     TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt     TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_payment_invoiceId ON Payment(invoiceId);
      CREATE INDEX IF NOT EXISTS idx_payment_clinicId  ON Payment(clinicId);

      CREATE TABLE IF NOT EXISTS Notification (
        id        TEXT PRIMARY KEY,
        userId    TEXT NOT NULL REFERENCES User(id),
        clinicId  TEXT NOT NULL REFERENCES Clinic(id),
        type      TEXT NOT NULL DEFAULT 'GENERAL',
        title     TEXT NOT NULL,
        titleAr   TEXT NOT NULL DEFAULT '',
        message   TEXT NOT NULL,
        messageAr TEXT NOT NULL DEFAULT '',
        isRead    INTEGER NOT NULL DEFAULT 0,
        readAt    TEXT,
        link      TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_notif_userId   ON Notification(userId);
      CREATE INDEX IF NOT EXISTS idx_notif_clinicId ON Notification(clinicId);
      CREATE INDEX IF NOT EXISTS idx_notif_isRead   ON Notification(isRead);

      CREATE TABLE IF NOT EXISTS AuditLog (
        id        TEXT PRIMARY KEY,
        clinicId  TEXT NOT NULL REFERENCES Clinic(id),
        userId    TEXT NOT NULL REFERENCES User(id),
        action    TEXT NOT NULL,
        entity    TEXT NOT NULL,
        entityId  TEXT NOT NULL,
        oldData   TEXT,
        newData   TEXT,
        ipAddress TEXT,
        userAgent TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_audit_clinicId ON AuditLog(clinicId);
      CREATE INDEX IF NOT EXISTS idx_audit_entity   ON AuditLog(entity);
      CREATE INDEX IF NOT EXISTS idx_audit_userId   ON AuditLog(userId);

      CREATE TABLE IF NOT EXISTS PortalSession (
        id         TEXT PRIMARY KEY,
        clinicId   TEXT NOT NULL REFERENCES Clinic(id),
        phone      TEXT NOT NULL,
        otp        TEXT NOT NULL,
        expiresAt  TEXT NOT NULL,
        isVerified INTEGER NOT NULL DEFAULT 0,
        verifiedAt TEXT,
        patientId  TEXT REFERENCES Patient(id),
        createdAt  TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `
  },
  // Future migrations added here — never modify above
]
