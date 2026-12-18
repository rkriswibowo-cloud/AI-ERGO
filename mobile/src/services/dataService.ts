import { addDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { backupAiRecommendation, backupAssessment, backupEmployee } from './appsScriptBackup';
import type { RiskLevel } from './nbm';

export type Employee = {
  id: string;
  nik: string;
  name: string;
  companyName: string;
  departmentName: string;
  positionName: string;
  gender: 'L' | 'P';
};

export type Assessment = {
  id: string;
  employeeId: string;
  employeeName: string;
  assessmentDate: string;
  totalScore: number;
  riskLevel: RiskLevel;
  dominantAreas: string;
  notes: string;
  scores: Record<string, number>;
};

export type AiRecommendation = {
  id: string;
  assessmentId: string;
  employeeName: string;
  provider: string;
  model: string;
  recommendationText: string;
  createdAt: string;
};

let localEmployees: Employee[] = [
  {
    id: 'emp-1',
    nik: '3515010101',
    name: 'Budi Santoso',
    companyName: 'PT Maju Bersama',
    departmentName: 'Produksi',
    positionName: 'Operator Assembly',
    gender: 'L',
  },
];
let localAssessments: Assessment[] = [];
let localAi: AiRecommendation[] = [];

export async function fetchEmployees(): Promise<Employee[]> {
  if (!isFirebaseConfigured || !db) return localEmployees;
  const snap = await getDocs(query(collection(db, 'employees'), orderBy('name', 'asc')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Employee, 'id'>) }));
}

export async function createEmployee(input: Omit<Employee, 'id'>): Promise<Employee> {
  let created: Employee;
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, 'employees'), input);
    created = { id: ref.id, ...input };
  } else {
    created = { id: `emp-${Date.now()}`, ...input };
    localEmployees = [created, ...localEmployees];
  }
  void backupEmployee(created).catch(() => {});
  return created;
}

export async function fetchAssessments(): Promise<Assessment[]> {
  if (!isFirebaseConfigured || !db) return localAssessments;
  const snap = await getDocs(query(collection(db, 'assessments'), orderBy('assessmentDate', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Assessment, 'id'>) }));
}

export async function createAssessment(input: Omit<Assessment, 'id'>): Promise<Assessment> {
  let created: Assessment;
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, 'assessments'), input);
    created = { id: ref.id, ...input };
  } else {
    created = { id: `asm-${Date.now()}`, ...input };
    localAssessments = [created, ...localAssessments];
  }
  void backupAssessment(created).catch(() => {});
  return created;
}

export async function fetchAiRecommendations(): Promise<AiRecommendation[]> {
  if (!isFirebaseConfigured || !db) return localAi;
  const snap = await getDocs(query(collection(db, 'ai_recommendations'), orderBy('createdAt', 'desc')));
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiRecommendation, 'id'>) }));
}

export async function createAiRecommendation(input: Omit<AiRecommendation, 'id'>): Promise<AiRecommendation> {
  let created: AiRecommendation;
  if (isFirebaseConfigured && db) {
    const ref = await addDoc(collection(db, 'ai_recommendations'), input);
    created = { id: ref.id, ...input };
  } else {
    created = { id: `ai-${Date.now()}`, ...input };
    localAi = [created, ...localAi];
  }
  void backupAiRecommendation(created).catch(() => {});
  return created;
}
