import { loadAppSettings } from './settingsStorage';

async function postToGas<T>(
  payload: Record<string, unknown>,
  overrideUrl?: string,
  overrideSecret?: string,
): Promise<T> {
  const settings = await loadAppSettings();
  const url = (overrideUrl ?? settings.gasBackupUrl).trim();
  const secret = (overrideSecret ?? settings.gasBackupSecret).trim();
  if (!url) throw new Error('URL Google Apps Script Backup belum diisi.');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({ ...payload, secret }),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => null)) as (T & { ok?: boolean; error?: string }) | null;
    if (!response.ok || !data || data.ok === false) {
      throw new Error(data?.error ?? `Apps Script merespons HTTP ${response.status}.`);
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export async function pingBackup(url?: string, secret?: string): Promise<{ spreadsheetName?: string; timestamp?: string }> {
  return postToGas<{ spreadsheetName?: string; timestamp?: string }>({ action: 'ping' }, url, secret);
}

export async function backupAssessment(data: {
  id: string;
  assessmentDate: string;
  employeeName: string;
  totalScore: number;
  riskLevel: string;
  dominantAreas: string;
  notes: string;
  scores: Record<string, number>;
}): Promise<void> {
  const settings = await loadAppSettings();
  if (!settings.gasBackupUrl) return;
  await postToGas({ action: 'backup_assessment', data });
}

export async function backupEmployee(data: {
  id: string;
  nik: string;
  name: string;
  companyName: string;
  departmentName: string;
  positionName: string;
  gender: string;
}): Promise<void> {
  const settings = await loadAppSettings();
  if (!settings.gasBackupUrl) return;
  await postToGas({ action: 'backup_employee', data });
}

export async function backupAiRecommendation(data: {
  id: string;
  assessmentId: string;
  employeeName: string;
  provider: string;
  model: string;
  recommendationText: string;
}): Promise<void> {
  const settings = await loadAppSettings();
  if (!settings.gasBackupUrl) return;
  await postToGas({ action: 'backup_ai', data });
}

export async function uploadFileToDrive(params: {
  fileName: string;
  mimeType: string;
  base64Data: string;
}): Promise<{ fileId: string; fileUrl: string }> {
  return postToGas<{ fileId: string; fileUrl: string }>({
    action: 'upload_file',
    ...params,
  });
}
