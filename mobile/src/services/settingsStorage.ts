import * as SecureStore from 'expo-secure-store';

export type AiProvider = 'gemini' | 'groq';

export type AppSettings = {
  aiProvider: AiProvider;
  aiModel: string;
  aiApiKey: string;
  gasBackupUrl: string;
  gasBackupSecret: string;
};

const SETTINGS_KEY = 'aiergo.mobile.settings.v1';
const defaultGasUrl = (process.env.EXPO_PUBLIC_GAS_BACKUP_URL ?? '').trim();

export const DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-2.0-flash',
  groq: 'llama-3.3-70b-versatile',
};

export const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: 'gemini',
  aiModel: DEFAULT_MODELS.gemini,
  aiApiKey: '',
  gasBackupUrl: defaultGasUrl,
  gasBackupSecret: '',
};

let memorySettings: AppSettings | null = null;

export async function loadAppSettings(): Promise<AppSettings> {
  if (memorySettings) return memorySettings;
  try {
    const raw = await SecureStore.getItemAsync(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      const provider: AiProvider = parsed.aiProvider === 'groq' ? 'groq' : 'gemini';
      memorySettings = {
        aiProvider: provider,
        aiModel: (parsed.aiModel || DEFAULT_MODELS[provider]).trim(),
        aiApiKey: (parsed.aiApiKey ?? '').trim(),
        gasBackupUrl: (parsed.gasBackupUrl ?? defaultGasUrl).trim(),
        gasBackupSecret: (parsed.gasBackupSecret ?? '').trim(),
      };
      return memorySettings;
    }
  } catch {
    // Use default settings when SecureStore is unavailable.
  }
  memorySettings = { ...DEFAULT_SETTINGS };
  return memorySettings;
}

export async function saveAppSettings(next: AppSettings): Promise<AppSettings> {
  const provider: AiProvider = next.aiProvider === 'groq' ? 'groq' : 'gemini';
  const normalized: AppSettings = {
    aiProvider: provider,
    aiModel: (next.aiModel || DEFAULT_MODELS[provider]).trim(),
    aiApiKey: next.aiApiKey.trim(),
    gasBackupUrl: next.gasBackupUrl.trim(),
    gasBackupSecret: next.gasBackupSecret.trim(),
  };
  memorySettings = normalized;
  await SecureStore.setItemAsync(SETTINGS_KEY, JSON.stringify(normalized));
  return normalized;
}
