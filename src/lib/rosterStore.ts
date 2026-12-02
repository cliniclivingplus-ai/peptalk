import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getFirestoreDb } from './firebaseAdmin';

const FIRESTORE_COLLECTION = 'peptalk';
const FIRESTORE_DOC = 'roster';

export interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: string;
  status: 'active' | 'suspended';
  currentPassword?: string;
  previousPassword?: string;
  passwordGeneratedAt?: string;
  addedAt: string;
  lastNotifiedAt?: string;
}

export interface PasswordHistoryItem {
  password: string;
  rotatedAt: string;
  weekLabel: string;
}

export interface WeeklyAccess {
  currentPassword: string;
  generatedAt: string;
  expiresAt: string;
  weekLabel: string;
  history: PasswordHistoryItem[];
}

interface RosterData {
  staff: StaffMember[];
  weeklyAccess: WeeklyAccess;
}

// In-memory cache
let cachedData: RosterData | null = null;

// Generate readable clinical week label, e.g. "Week of Nov 21 - Nov 28, 2026"
export function generateWeekLabel(startDate = new Date()): string {
  const endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
  const startStr = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endStr = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `Week of ${startStr} – ${endStr}`;
}

// Generate secure, medical-grade, memorable passcode, e.g. "LivingPlus-Nov21-7392"
export function generateWeeklyPasscode(): string {
  const now = new Date();
  const month = now.toLocaleDateString('en-US', { month: 'short' });
  const day = String(now.getDate()).padStart(2, '0');
  const randomSuffix = crypto.randomInt(1000, 9999).toString();
  return `LivingPlus-${month}${day}-${randomSuffix}`;
}

// Generate unique, personalized weekly passcode for an individual doctor, e.g. "LivingPlus-Shakthi-8429"
export function generateStaffWeeklyPasscode(nameOrEmail: string): string {
  const cleanToken = nameOrEmail
    .replace(/^Dr\.?\s*/i, '')
    .split('@')[0]
    .replace(/[^a-zA-Z]/g, '') || 'Doctor';
  const capitalized = cleanToken.charAt(0).toUpperCase() + cleanToken.slice(1, 10).toLowerCase();
  const randomSuffix = crypto.randomInt(1000, 9999).toString();
  return `LivingPlus-${capitalized}-${randomSuffix}`;
}

function getDefaultData(): RosterData {
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const defaultPassword = process.env.CLINIC_PASSWORD || 'LivingPlus-Nov21-8429';

  return {
    staff: [
      {
        id: 'staff-shakthi',
        email: 'shakthi@cliniclivingplus.com',
        name: 'Dr. Shakthi',
        role: 'Doctor',
        status: 'active',
        currentPassword: 'LivingPlus-Shakthi-8429',
        passwordGeneratedAt: now.toISOString(),
        addedAt: now.toISOString(),
      },
      {
        id: 'staff-sulaba',
        email: 'dr.sulaba@cliniclivingplus.com',
        name: 'Dr. Sulaba',
        role: 'Clinic Staff',
        status: 'active',
        currentPassword: 'LivingPlus-Sulaba-9439',
        passwordGeneratedAt: now.toISOString(),
        addedAt: now.toISOString(),
      },
      {
        id: 'staff-ritika',
        email: 'ritika.raj@cliniclivingplus.com',
        name: 'Ritika Raj',
        role: 'Clinic Staff',
        status: 'active',
        currentPassword: 'LivingPlus-Ritikaraj-7824',
        passwordGeneratedAt: now.toISOString(),
        addedAt: now.toISOString(),
      },
      {
        id: 'staff-tejasuday',
        email: 'dr.tejasuday@cliniclivingplus.com',
        name: 'Dr. Tejas Uday',
        role: 'Clinic Staff',
        status: 'active',
        currentPassword: 'LivingPlus-Tejasuday-6691',
        passwordGeneratedAt: now.toISOString(),
        addedAt: now.toISOString(),
      },
      {
        id: 'staff-yashsvi',
        email: 'dr.yashsvi@cliniclivingplus.com',
        name: 'Dr. Yashsvi',
        role: 'Clinic Staff',
        status: 'active',
        currentPassword: 'LivingPlus-Yashsvi-4570',
        passwordGeneratedAt: now.toISOString(),
        addedAt: now.toISOString(),
      },
    ],
    weeklyAccess: {
      currentPassword: defaultPassword,
      generatedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      weekLabel: generateWeekLabel(now),
      history: [
        {
          password: defaultPassword,
          rotatedAt: now.toISOString(),
          weekLabel: generateWeekLabel(now),
        },
      ],
    },
  };
}

function getStoragePath(): string {
  try {
    const localDir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(localDir)) {
      try {
        fs.mkdirSync(localDir, { recursive: true });
      } catch {
        // Ignored in read-only environment
      }
    }
    const localPath = path.join(localDir, 'clinic_roster.json');
    if (fs.existsSync(localPath)) {
      fs.accessSync(localPath, fs.constants.W_OK);
      return localPath;
    } else if (fs.existsSync(localDir)) {
      const defaultContent = getDefaultData();
      fs.writeFileSync(localPath, JSON.stringify(defaultContent, null, 2), { flag: 'wx' });
      return localPath;
    }
  } catch {
    // Falls through to /tmp
  }

  const tmpPath = path.join('/tmp', 'clinic_roster.json');
  if (!fs.existsSync(tmpPath)) {
    try {
      fs.writeFileSync(tmpPath, JSON.stringify(getDefaultData(), null, 2), 'utf-8');
    } catch {
      // Ignored
    }
  }
  return tmpPath;
}

async function loadData(): Promise<RosterData> {
  const db = getFirestoreDb();
  let data: RosterData | null = null;

  if (db) {
    // Always read fresh from Firestore so every serverless instance sees the same roster
    const ref = db.collection(FIRESTORE_COLLECTION).doc(FIRESTORE_DOC);
    const snap = await ref.get();
    if (snap.exists) {
      data = snap.data() as RosterData;
    } else {
      data = getDefaultData();
      await ref.set(JSON.parse(JSON.stringify(data)));
    }
  } else {
    if (cachedData) return cachedData;
    try {
      const filePath = getStoragePath();
      if (fs.existsSync(filePath)) {
        const text = fs.readFileSync(filePath, 'utf-8');
        data = JSON.parse(text) as RosterData;
      }
    } catch (err) {
      console.warn('[RosterStore] Error loading data from disk:', err);
    }
  }
  if (!data) {
    data = getDefaultData();
  }
  data.staff = data.staff || [];

  // Ensure every staff member has their own unique active weekly password
  let modified = false;
  const nowIso = new Date().toISOString();
  for (const member of data.staff) {
    if (!member.currentPassword) {
      member.currentPassword = generateStaffWeeklyPasscode(member.name || member.email);
      member.passwordGeneratedAt = member.passwordGeneratedAt || nowIso;
      modified = true;
    }
  }

  cachedData = data;
  if (modified) {
    await saveData(data);
  }
  return data;
}

async function saveData(data: RosterData): Promise<void> {
  cachedData = data;
  const db = getFirestoreDb();
  if (db) {
    // Strip undefined values (Firestore rejects them)
    await db.collection(FIRESTORE_COLLECTION).doc(FIRESTORE_DOC).set(JSON.parse(JSON.stringify(data)));
    return;
  }
  try {
    const filePath = getStoragePath();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[RosterStore] Error persisting data to disk:', err);
  }
}

// ----------------------------------------------------------------------------
// STAFF ROSTER OPERATIONS
// ----------------------------------------------------------------------------

export async function getRoster(): Promise<StaffMember[]> {
  const data = await loadData();
  return data.staff;
}

export async function getStaffByEmail(email: string): Promise<StaffMember | null> {
  const normalized = email.trim().toLowerCase();
  const data = await loadData();
  return data.staff.find((s) => s.email.toLowerCase() === normalized) || null;
}

export async function addStaff(
  email: string,
  name?: string,
  role?: string
): Promise<{ success: boolean; staff?: StaffMember; error?: string }> {
  const normalized = email.trim().toLowerCase();

  if (!normalized.endsWith('@cliniclivingplus.com')) {
    return { success: false, error: 'Only @cliniclivingplus.com email addresses can be added to the clinic staff roster.' };
  }

  const data = await loadData();
  const existing = data.staff.find((s) => s.email.toLowerCase() === normalized);
  if (existing) {
    return { success: false, error: 'This email is already in the clinic roster.' };
  }

  const derivedName = name?.trim() || normalized.split('@')[0].replace('.', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const nowIso = new Date().toISOString();
  const individualPassword = generateStaffWeeklyPasscode(derivedName);

  const newStaff: StaffMember = {
    id: `staff-${Date.now()}-${crypto.randomInt(100, 999)}`,
    email: normalized,
    name: derivedName,
    role: role?.trim() || 'Attending Physician',
    status: 'active',
    currentPassword: individualPassword,
    passwordGeneratedAt: nowIso,
    addedAt: nowIso,
  };

  data.staff.push(newStaff);
  await saveData(data);
  return { success: true, staff: newStaff };
}

export async function removeStaff(idOrEmail: string): Promise<{ success: boolean; error?: string }> {
  const data = await loadData();
  const target = idOrEmail.trim().toLowerCase();
  const initialCount = data.staff.length;

  data.staff = data.staff.filter((s) => s.id !== target && s.email.toLowerCase() !== target);

  if (data.staff.length === initialCount) {
    return { success: false, error: 'Staff member not found.' };
  }

  await saveData(data);
  return { success: true };
}

export async function toggleStaffStatus(
  idOrEmail: string,
  status: 'active' | 'suspended'
): Promise<{ success: boolean; error?: string }> {
  const data = await loadData();
  const target = idOrEmail.trim().toLowerCase();
  const staff = data.staff.find((s) => s.id === target || s.email.toLowerCase() === target);

  if (!staff) {
    return { success: false, error: 'Staff member not found.' };
  }

  staff.status = status;
  await saveData(data);
  return { success: true };
}

export async function recordStaffNotification(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const data = await loadData();
  const staff = data.staff.find((s) => s.email.toLowerCase() === normalized);
  if (staff) {
    staff.lastNotifiedAt = new Date().toISOString();
    await saveData(data);
  }
}

// ----------------------------------------------------------------------------
// WEEKLY PASSWORD ROTATION OPERATIONS
// ----------------------------------------------------------------------------

export async function getWeeklyAccess(): Promise<WeeklyAccess> {
  const data = await loadData();
  return data.weeklyAccess;
}

/**
 * Rotate or set an individual staff member's unique password
 */
export async function rotateStaffPassword(
  idOrEmail: string,
  customPassword?: string
): Promise<{ success: boolean; staff?: StaffMember; error?: string }> {
  const data = await loadData();
  const target = idOrEmail.trim().toLowerCase();
  const staff = data.staff.find((s) => s.id === target || s.email.toLowerCase() === target);

  if (!staff) {
    return { success: false, error: 'Staff member not found on roster.' };
  }

  const newPass = (customPassword || generateStaffWeeklyPasscode(staff.name || staff.email)).trim();
  if (staff.currentPassword && staff.currentPassword !== newPass) {
    staff.previousPassword = staff.currentPassword;
  }
  staff.currentPassword = newPass;
  staff.passwordGeneratedAt = new Date().toISOString();

  await saveData(data);
  return { success: true, staff };
}

/**
 * Rotate weekly passwords for the entire clinic:
 * - Generates a distinct individual password for every active doctor
 * - Updates baseline weekly access metadata and history
 */
export async function rotateWeeklyPassword(customPassword?: string): Promise<WeeklyAccess> {
  const data = await loadData();
  const now = new Date();
  const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const newPassword = (customPassword || generateWeeklyPasscode()).trim();
  const newWeekLabel = generateWeekLabel(now);

  // Generate a fresh unique password for each active staff member (retaining last week's password as previousPassword)
  for (const staff of data.staff) {
    if (staff.status === 'active') {
      if (staff.currentPassword) {
        staff.previousPassword = staff.currentPassword;
      }
      staff.currentPassword = generateStaffWeeklyPasscode(staff.name || staff.email);
      staff.passwordGeneratedAt = now.toISOString();
    }
  }

  const historyItem: PasswordHistoryItem = {
    password: data.weeklyAccess.currentPassword,
    rotatedAt: data.weeklyAccess.generatedAt,
    weekLabel: data.weeklyAccess.weekLabel,
  };

  const updatedHistory = [historyItem, ...(data.weeklyAccess.history || [])].slice(0, 10);

  data.weeklyAccess = {
    currentPassword: newPassword,
    generatedAt: now.toISOString(),
    expiresAt: expires.toISOString(),
    weekLabel: newWeekLabel,
    history: updatedHistory,
  };

  await saveData(data);
  return data.weeklyAccess;
}

// ----------------------------------------------------------------------------
// VALIDATION & AUTHENTICATION
// ----------------------------------------------------------------------------

export async function validateStaffLogin(
  email: string,
  password: string
): Promise<{ valid: boolean; staff?: StaffMember; reason?: string }> {
  const normalized = email.trim().toLowerCase();
  const data = await loadData();

  // 1. Strict Domain Check
  if (!normalized.endsWith('@cliniclivingplus.com')) {
    return {
      valid: false,
      reason: 'Access Restricted: Only authorized staff with an @cliniclivingplus.com email address may sign in.',
    };
  }

  // 2. Check if email exists in active roster
  const staff = data.staff.find((s) => s.email.toLowerCase() === normalized);
  if (!staff) {
    return {
      valid: false,
      reason: `Access Denied: The email ${normalized} is not registered on the active ClinicLivingPlus staff roster. Please contact the administrator.`,
    };
  }

  // 3. Check if staff status is suspended
  if (staff.status === 'suspended') {
    return {
      valid: false,
      reason: 'Access Suspended: Your clinic access has been temporarily suspended by the clinic administrator.',
    };
  }

  // 4. Verify Password:
  // Accepts the doctor's current or previous week's password, the shared current or previous weekly password, or master admin key
  const cleanPassword = password.trim();
  const staffSpecificPassword = staff.currentPassword?.trim();
  const staffPreviousPassword = staff.previousPassword?.trim();
  const activeGeneralPassword = data.weeklyAccess.currentPassword?.trim();
  const previousGeneralPassword = data.weeklyAccess.history?.[0]?.password?.trim();
  const masterPassword = (process.env.CLINIC_PASSWORD || 'ClinicLivingPlus2026!').trim();
  const adminSecret = (process.env.ADMIN_SECRET || 'ClinicLivingAdmin2026!').trim();

  const isStaffSpecificMatch =
    (staffSpecificPassword && cleanPassword === staffSpecificPassword) ||
    (staffPreviousPassword && cleanPassword === staffPreviousPassword);
  const isGeneralWeeklyMatch =
    (activeGeneralPassword && cleanPassword === activeGeneralPassword) ||
    (previousGeneralPassword && cleanPassword === previousGeneralPassword);
  const isMasterMatch = cleanPassword === masterPassword || cleanPassword === adminSecret;

  if (!isStaffSpecificMatch && !isGeneralWeeklyMatch && !isMasterMatch) {
    return {
      valid: false,
      reason: `Incorrect weekly password. Please enter your personal active weekly password sent to your email (${staff.email}).`,
    };
  }

  return { valid: true, staff };
}

export function verifyAdminSecret(secret: string): boolean {
  const configured = process.env.ADMIN_SECRET || 'ClinicLivingAdmin2026!';
  const inputBuffer = Buffer.from(secret.trim());
  const targetBuffer = Buffer.from(configured);
  if (inputBuffer.length !== targetBuffer.length) return false;
  return crypto.timingSafeEqual(inputBuffer, targetBuffer);
}
