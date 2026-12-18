export type BodyPart = {
  code: string;
  name: string;
};

export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi' | 'Sangat Tinggi';

export const BODY_PARTS: BodyPart[] = [
  { code: 'neck_upper', name: 'Leher Atas (Upper Neck)' },
  { code: 'neck_lower', name: 'Leher Bawah (Lower Neck)' },
  { code: 'shoulder_left', name: 'Bahu Kiri (Left Shoulder)' },
  { code: 'shoulder_right', name: 'Bahu Kanan (Right Shoulder)' },
  { code: 'arm_upper_left', name: 'Lengan Atas Kiri (Left Upper Arm)' },
  { code: 'back_upper', name: 'Punggung (Upper Back)' },
  { code: 'arm_upper_right', name: 'Lengan Atas Kanan (Right Upper Arm)' },
  { code: 'waist', name: 'Pinggang (Waist / Lower Back)' },
  { code: 'hips', name: 'Pinggul (Hips)' },
  { code: 'bottom', name: 'Pantat (Buttocks)' },
  { code: 'elbow_left', name: 'Siku Kiri (Left Elbow)' },
  { code: 'elbow_right', name: 'Siku Kanan (Right Elbow)' },
  { code: 'forearm_left', name: 'Lengan Bawah Kiri (Left Forearm)' },
  { code: 'forearm_right', name: 'Lengan Bawah Kanan (Right Forearm)' },
  { code: 'wrist_left', name: 'Pergelangan Tangan Kiri (Left Wrist)' },
  { code: 'wrist_right', name: 'Pergelangan Tangan Kanan (Right Wrist)' },
  { code: 'hand_left', name: 'Tangan Kiri (Left Hand)' },
  { code: 'hand_right', name: 'Tangan Kanan (Right Hand)' },
  { code: 'thigh_left', name: 'Paha Kiri (Left Thigh)' },
  { code: 'thigh_right', name: 'Paha Kanan (Right Thigh)' },
  { code: 'knee_left', name: 'Lutut Kiri (Left Knee)' },
  { code: 'knee_right', name: 'Lutut Kanan (Right Knee)' },
  { code: 'calf_left', name: 'Betis Kiri (Left Calf)' },
  { code: 'calf_right', name: 'Betis Kanan (Right Calf)' },
  { code: 'ankle_left', name: 'Pergelangan Kaki Kiri (Left Ankle)' },
  { code: 'ankle_right', name: 'Pergelangan Kaki Kanan (Right Ankle)' },
  { code: 'foot_left', name: 'Kaki Kiri (Left Foot)' },
  { code: 'foot_right', name: 'Kaki Kanan (Right Foot)' },
];

export const SCORE_LABELS = [
  { value: 0, label: '0 · Tidak Sakit' },
  { value: 1, label: '1 · Agak Sakit' },
  { value: 2, label: '2 · Sakit' },
  { value: 3, label: '3 · Sangat Sakit' },
] as const;

export function calculateScore(scores: Record<string, number>): number {
  let total = 0;
  for (const part of BODY_PARTS) {
    const raw = Number(scores[part.code] ?? 0);
    const clamped = Math.max(0, Math.min(3, Math.round(Number.isFinite(raw) ? raw : 0)));
    total += clamped;
  }
  return total;
}

export function determineRiskLevel(totalScore: number): RiskLevel {
  if (totalScore <= 20) return 'Rendah';
  if (totalScore <= 41) return 'Sedang';
  if (totalScore <= 62) return 'Tinggi';
  return 'Sangat Tinggi';
}

export function getDominantBodyAreas(scores: Record<string, number>): string {
  const severe: string[] = [];
  for (const part of BODY_PARTS) {
    if ((scores[part.code] ?? 0) >= 2) {
      severe.push(part.name.split(' (')[0]);
    }
  }
  return severe.length > 0 ? severe.join(', ') : 'Tidak ada keluhan signifikan';
}
