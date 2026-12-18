import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  LayoutAnimation,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Ionicons from '@expo/vector-icons/Ionicons';
import { isFirebaseConfigured } from './src/config/firebase';
import { NordicBodyMap, SCORE_COLORS } from './src/components/NordicBodyMap';
import {
  BODY_PARTS,
  SCORE_LABELS,
  calculateScore,
  determineRiskLevel,
  getDominantBodyAreas,
  type RiskLevel,
} from './src/services/nbm';
import {
  DEFAULT_MODELS,
  DEFAULT_SETTINGS,
  loadAppSettings,
  saveAppSettings,
  type AiProvider,
  type AppSettings,
} from './src/services/settingsStorage';
import { generateErgonomicRecommendation, testAiApiKey } from './src/services/aiService';
import { backupAssessment, pingBackup } from './src/services/appsScriptBackup';
import {
  createAiRecommendation,
  createAssessment,
  createEmployee,
  fetchAiRecommendations,
  fetchAssessments,
  fetchEmployees,
  type AiRecommendation,
  type Assessment,
  type Employee,
} from './src/services/dataService';

type TabKey = 'dashboard' | 'karyawan' | 'asesmen' | 'ai' | 'pengaturan';

const colors = {
  bg: '#f1f5f9',
  card: '#ffffff',
  primary: '#2563eb',
  primaryDark: '#1e3a8a',
  primarySoft: '#dbeafe',
  ink: '#0f172a',
  muted: '#475569',
  border: '#cbd5e1',
  success: '#047857',
  successBg: '#d1fae5',
  warn: '#b45309',
  warnBg: '#fef3c7',
  danger: '#b91c1c',
  dangerBg: '#fee2e2',
};

const RISK_STYLE: Record<RiskLevel, { bg: string; fg: string }> = {
  Rendah: { bg: '#d1fae5', fg: '#047857' },
  Sedang: { bg: '#fef3c7', fg: '#b45309' },
  Tinggi: { bg: '#ffedd5', fg: '#c2410c' },
  'Sangat Tinggi': { bg: '#fee2e2', fg: '#b91c1c' },
};

export default function App() {
  return (
    <SafeAreaProvider>
      <MainScreen />
    </SafeAreaProvider>
  );
}

function MainScreen() {
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [aiList, setAiList] = useState<AiRecommendation[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Employee form + search
  const [empFormOpen, setEmpFormOpen] = useState(false);
  const [empQuery, setEmpQuery] = useState('');
  const [empName, setEmpName] = useState('');
  const [empNik, setEmpNik] = useState('');
  const [empDept, setEmpDept] = useState('');
  const [empPos, setEmpPos] = useState('');

  // Assessment NBM form
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [selectedBodyPart, setSelectedBodyPart] = useState<string | null>('neck_upper');
  const [nbmMode, setNbmMode] = useState<'visual' | 'list'>('visual');
  const [notes, setNotes] = useState('');

  // Settings feedback
  const [keyStatus, setKeyStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function loadAll(isPullRefresh = false) {
    if (isPullRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [cfg, emps, asms, ais] = await Promise.all([
        loadAppSettings(),
        fetchEmployees(),
        fetchAssessments(),
        fetchAiRecommendations(),
      ]);
      setSettings(cfg);
      setEmployees(emps);
      setAssessments(asms);
      setAiList(ais);
      if (!selectedEmpId && emps[0]) setSelectedEmpId(emps[0].id);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, []);

  const totalScore = useMemo(() => calculateScore(scores), [scores]);
  const riskLevel = useMemo(() => determineRiskLevel(totalScore), [totalScore]);
  const filteredEmployees = useMemo(() => {
    const q = empQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter((e) =>
      [e.name, e.nik, e.departmentName, e.positionName].some((v) => v.toLowerCase().includes(q)),
    );
  }, [employees, empQuery]);

  async function handleAddEmployee() {
    if (!empName.trim()) {
      Alert.alert('Validasi', 'Nama karyawan wajib diisi.');
      return;
    }
    setBusy(true);
    try {
      const created = await createEmployee({
        nik: empNik.trim() || '-',
        name: empName.trim(),
        companyName: 'Perusahaan Utama',
        departmentName: empDept.trim() || 'Umum',
        positionName: empPos.trim() || 'Staf',
        gender: 'L',
      });
      setEmployees((prev) => [created, ...prev]);
      if (!selectedEmpId) setSelectedEmpId(created.id);
      setEmpName('');
      setEmpNik('');
      setEmpDept('');
      setEmpPos('');
      setEmpFormOpen(false);
      Alert.alert('Berhasil', 'Data karyawan berhasil disimpan.');
    } catch (e) {
      Alert.alert('Gagal', e instanceof Error ? e.message : 'Gagal menyimpan karyawan.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveAssessment() {
    const emp = employees.find((e) => e.id === selectedEmpId) ?? employees[0];
    if (!emp) {
      Alert.alert('Validasi', 'Tambahkan minimal 1 karyawan terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      const created = await createAssessment({
        employeeId: emp.id,
        employeeName: emp.name,
        assessmentDate: new Date().toISOString().slice(0, 10),
        totalScore,
        riskLevel,
        dominantAreas: getDominantBodyAreas(scores),
        notes: notes.trim(),
        scores,
      });
      setAssessments((prev) => [created, ...prev]);
      setScores({});
      setNotes('');
      Alert.alert('Berhasil', `Asesmen NBM tersimpan (Skor ${created.totalScore} · ${created.riskLevel}).`);
    } catch (e) {
      Alert.alert('Gagal', e instanceof Error ? e.message : 'Gagal menyimpan asesmen.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerateAi(assessment: Assessment) {
    setBusy(true);
    try {
      const emp = employees.find((e) => e.id === assessment.employeeId);
      const result = await generateErgonomicRecommendation({
        provider: settings.aiProvider,
        apiKey: settings.aiApiKey,
        model: settings.aiModel,
        employeeName: assessment.employeeName,
        positionName: emp?.positionName ?? '',
        totalScore: assessment.totalScore,
        riskLevel: assessment.riskLevel,
        dominantAreas: assessment.dominantAreas,
      });
      const saved = await createAiRecommendation({
        assessmentId: assessment.id,
        employeeName: assessment.employeeName,
        provider: result.source === 'ai' ? settings.aiProvider : 'rule-based',
        model: result.source === 'ai' ? settings.aiModel : 'offline-fallback',
        recommendationText: result.text,
        createdAt: new Date().toISOString(),
      });
      setAiList((prev) => [saved, ...prev]);
      Alert.alert('Selesai', 'Rekomendasi ergonomi berhasil dibuat.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCheckApiKey() {
    setBusy(true);
    setKeyStatus(null);
    try {
      const res = await testAiApiKey(settings.aiProvider, settings.aiApiKey, settings.aiModel);
      setKeyStatus({ ok: res.valid, text: res.message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings() {
    setBusy(true);
    try {
      const saved = await saveAppSettings(settings);
      setSettings(saved);
      Alert.alert('Berhasil', 'Pengaturan AI & Backup tersimpan aman di perangkat.');
    } finally {
      setBusy(false);
    }
  }

  async function handleTestBackup() {
    setBusy(true);
    setBackupStatus(null);
    try {
      const res = await pingBackup(settings.gasBackupUrl, settings.gasBackupSecret);
      setBackupStatus({
        ok: true,
        text: `Terhubung ke "${res.spreadsheetName ?? 'Spreadsheet'}" (${res.timestamp ?? 'OK'}).`,
      });
    } catch (e) {
      setBackupStatus({
        ok: false,
        text: e instanceof Error ? e.message : 'Gagal menghubungi Apps Script.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleBackupAllAssessments() {
    if (!settings.gasBackupUrl.trim()) {
      Alert.alert('Info', 'Isi URL Web App Apps Script terlebih dahulu.');
      return;
    }
    setBusy(true);
    try {
      await saveAppSettings(settings);
      for (const item of assessments) {
        await backupAssessment(item);
      }
      Alert.alert('Berhasil', `${assessments.length} data asesmen dicadangkan ke Google Sheets.`);
    } catch (e) {
      Alert.alert('Gagal', e instanceof Error ? e.message : 'Backup gagal.');
    } finally {
      setBusy(false);
    }
  }

  const highRiskCount = assessments.filter((a) => a.riskLevel === 'Tinggi' || a.riskLevel === 'Sangat Tinggi').length;

  return (
    <SafeAreaView style={s.page}>
      <StatusBar style="light" />
      <View style={s.header}>
        <View style={s.headerLeft}>
          <View style={s.brandIcon}>
            <Ionicons name="body" size={20} color="#ffffff" />
          </View>
          <View>
            <Text style={s.brand}>AI-Ergo Mobile</Text>
            <Text style={s.subBrand}>
              {isFirebaseConfigured ? 'Firebase Cloud Aktif' : 'Mode Lokal'}
            </Text>
          </View>
        </View>
        {(loading || busy) ? (
          <ActivityIndicator color="#ffffff" />
        ) : (
          <Pressable onPress={() => void loadAll(true)} style={({ pressed }) => [s.refreshBtn, pressed && { opacity: 0.7 }]}>
            <Ionicons name="refresh" size={18} color="#ffffff" />
          </Pressable>
        )}
      </View>

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadAll(true)} colors={[colors.primary]} />}
      >
        {tab === 'dashboard' && (
          <View style={s.section}>
            <View style={s.heroBanner}>
              <Text style={s.heroTitle}>Pemantauan Ergonomi NBM</Text>
              <Text style={s.heroSubtitle}>Evaluasi 28 titik keluhan muskuloskeletal &amp; analisis AI</Text>
              <View style={s.quickGrid}>
                <QuickAction icon="body-outline" label="Isi NBM" onPress={() => setTab('asesmen')} />
                <QuickAction icon="person-add-outline" label="Karyawan" onPress={() => { setTab('karyawan'); setEmpFormOpen(true); }} />
                <QuickAction icon="sparkles-outline" label="Analisis AI" onPress={() => setTab('ai')} />
                <QuickAction icon="settings-outline" label="Setelan" onPress={() => setTab('pengaturan')} />
              </View>
            </View>

            <View style={s.grid}>
              <StatCard icon="people" tone="#2563eb" label="Karyawan" value={String(employees.length)} onPress={() => setTab('karyawan')} />
              <StatCard icon="clipboard" tone="#0891b2" label="Asesmen NBM" value={String(assessments.length)} onPress={() => setTab('asesmen')} />
              <StatCard icon="sparkles" tone="#7c3aed" label="Analisis AI" value={String(aiList.length)} onPress={() => setTab('ai')} />
              <StatCard icon="warning" tone="#dc2626" label="Risiko Tinggi+" value={String(highRiskCount)} onPress={() => setTab('ai')} />
            </View>

            <View style={s.card}>
              <Text style={s.cardTitle}>Status Koneksi &amp; Keamanan</Text>
              <StatusRow ok={isFirebaseConfigured} label="Database Firebase (Firestore)" value={isFirebaseConfigured ? 'Terhubung' : 'Belum diisi'} />
              <StatusRow ok={Boolean(settings.gasBackupUrl)} label="Backup Apps Script" value={settings.gasBackupUrl ? 'Siap' : 'Belum diatur'} />
              <StatusRow ok={Boolean(settings.aiApiKey)} label={`API Key AI (${settings.aiProvider.toUpperCase()})`} value={settings.aiApiKey ? 'Tersimpan aman' : 'Belum diisi'} />
            </View>
          </View>
        )}

        {tab === 'karyawan' && (
          <View style={s.section}>
            <View style={s.toolbar}>
              <View style={s.searchBox}>
                <Ionicons name="search-outline" size={18} color={colors.muted} />
                <TextInput
                  style={s.searchInput}
                  placeholder="Cari nama, NIK, atau jabatan…"
                  value={empQuery}
                  onChangeText={setEmpQuery}
                />
              </View>
              <Pressable
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setEmpFormOpen((v) => !v);
                }}
                style={({ pressed }) => [s.fabBtn, pressed && { opacity: 0.85 }]}
              >
                <Ionicons name={empFormOpen ? 'close' : 'add'} size={22} color="#fff" />
              </Pressable>
            </View>

            {empFormOpen && (
              <View style={s.card}>
                <Text style={s.cardTitle}>Tambah Karyawan Baru</Text>
                <TextInput style={s.input} placeholder="Nama lengkap" value={empName} onChangeText={setEmpName} />
                <TextInput style={s.input} placeholder="NIK / ID" value={empNik} onChangeText={setEmpNik} />
                <TextInput style={s.input} placeholder="Departemen" value={empDept} onChangeText={setEmpDept} />
                <TextInput style={s.input} placeholder="Jabatan" value={empPos} onChangeText={setEmpPos} />
                <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={() => void handleAddEmployee()} disabled={busy}>
                  <Text style={s.btnText}>Simpan Karyawan</Text>
                </Pressable>
              </View>
            )}

            {filteredEmployees.map((emp) => (
              <Pressable
                key={emp.id}
                onPress={() => {
                  setSelectedEmpId(emp.id);
                  setTab('asesmen');
                }}
                style={({ pressed }) => [s.empCard, pressed && { opacity: 0.85 }]}
              >
                <View style={s.avatar}>
                  <Text style={s.avatarText}>{emp.name.slice(0, 2).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.itemTitle}>{emp.name}</Text>
                  <Text style={s.muted}>{emp.positionName} · {emp.departmentName} (NIK {emp.nik})</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            ))}
          </View>
        )}

        {tab === 'asesmen' && (
          <View style={s.section}>
            <View style={s.card}>
              <View style={s.rowBetween}>
                <Text style={s.cardTitle}>Asesmen Nordic Body Map</Text>
                <Pressable onPress={() => { setScores({}); setNotes(''); }} style={s.resetPill}>
                  <Text style={s.resetText}>Reset</Text>
                </Pressable>
              </View>

              <Text style={s.muted}>Pilih Karyawan:</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
                {employees.map((emp) => (
                  <Pressable
                    key={emp.id}
                    onPress={() => setSelectedEmpId(emp.id)}
                    style={[s.chip, selectedEmpId === emp.id && s.chipActive]}
                  >
                    <Text style={[s.chipText, selectedEmpId === emp.id && s.chipTextActive]}>{emp.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={[s.scoreBanner, { backgroundColor: RISK_STYLE[riskLevel].bg }]}>
                <Text style={[s.scoreText, { color: RISK_STYLE[riskLevel].fg }]}>
                  Skor Total: {totalScore}/84 · Risiko {riskLevel}
                </Text>
              </View>

              <View style={s.segmentTabs}>
                <Pressable
                  onPress={() => setNbmMode('visual')}
                  style={[s.segmentTab, nbmMode === 'visual' && s.segmentTabActive]}
                >
                  <Ionicons name="body-outline" size={16} color={nbmMode === 'visual' ? '#fff' : colors.ink} />
                  <Text style={[s.segmentTabText, nbmMode === 'visual' && { color: '#fff' }]}>Peta Tubuh Interaktif</Text>
                </Pressable>
                <Pressable
                  onPress={() => setNbmMode('list')}
                  style={[s.segmentTab, nbmMode === 'list' && s.segmentTabActive]}
                >
                  <Ionicons name="list-outline" size={16} color={nbmMode === 'list' ? '#fff' : colors.ink} />
                  <Text style={[s.segmentTabText, nbmMode === 'list' && { color: '#fff' }]}>Daftar 28 Segmen</Text>
                </Pressable>
              </View>

              {nbmMode === 'visual' ? (
                <NordicBodyMap
                  scores={scores}
                  selectedPart={selectedBodyPart}
                  onSelectPart={(code) => setSelectedBodyPart(code)}
                  onChangeScore={(code, val) => setScores((prev) => ({ ...prev, [code]: val }))}
                />
              ) : (
                BODY_PARTS.map((part) => {
                  const current = scores[part.code] ?? 0;
                  return (
                    <View key={part.code} style={s.nbmRow}>
                      <Text style={s.nbmLabel}>{part.name}</Text>
                      <View style={s.nbmChoices}>
                        {SCORE_LABELS.map((opt) => {
                          const active = current === opt.value;
                          return (
                            <Pressable
                              key={opt.value}
                              onPress={() => setScores((prev) => ({ ...prev, [part.code]: opt.value }))}
                              style={[
                                s.nbmPill,
                                active && { backgroundColor: SCORE_COLORS[opt.value], borderColor: SCORE_COLORS[opt.value] },
                              ]}
                            >
                              <Text style={[s.nbmPillText, active && s.nbmPillTextActive]}>{opt.value}</Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    </View>
                  );
                })
              )}

              <TextInput
                style={s.input}
                placeholder="Catatan keluhan tambahan (opsional)"
                value={notes}
                onChangeText={setNotes}
              />
              <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.85 }]} onPress={() => void handleSaveAssessment()} disabled={busy}>
                <Text style={s.btnText}>Simpan Asesmen NBM</Text>
              </Pressable>
            </View>
          </View>
        )}

        {tab === 'ai' && (
          <View style={s.section}>
            <View style={s.card}>
              <Text style={s.cardTitle}>Riwayat Asesmen &amp; Analisis AI</Text>
              {assessments.length === 0 && <Text style={s.muted}>Belum ada asesmen NBM tersimpan.</Text>}
              {assessments.map((item) => (
                <View key={item.id} style={s.subCard}>
                  <View style={s.rowBetween}>
                    <Text style={s.itemTitle}>{item.employeeName}</Text>
                    <View style={[s.badge, { backgroundColor: RISK_STYLE[item.riskLevel].bg }]}>
                      <Text style={[s.badgeText, { color: RISK_STYLE[item.riskLevel].fg }]}>{item.riskLevel}</Text>
                    </View>
                  </View>
                  <Text style={s.muted}>{item.assessmentDate} · Skor {item.totalScore}/84 — {item.dominantAreas}</Text>
                  <Pressable style={({ pressed }) => [s.btnOutline, pressed && { opacity: 0.8 }]} onPress={() => void handleGenerateAi(item)} disabled={busy}>
                    <Text style={s.btnOutlineText}>Buat Rekomendasi AI</Text>
                  </Pressable>
                </View>
              ))}
            </View>
            {aiList.map((rec) => (
              <View key={rec.id} style={s.card}>
                <Text style={s.itemTitle}>{rec.employeeName} ({rec.provider})</Text>
                <Text style={s.body}>{rec.recommendationText}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'pengaturan' && (
          <View style={s.section}>
            <View style={s.card}>
              <Text style={s.cardTitle}>Konfigurasi API Key AI (Tidak Ditanam di APK)</Text>
              <View style={s.row}>
                {(['gemini', 'groq'] as AiProvider[]).map((prov) => (
                  <Pressable
                    key={prov}
                    onPress={() => setSettings((prev) => ({ ...prev, aiProvider: prov, aiModel: DEFAULT_MODELS[prov] }))}
                    style={[s.chip, settings.aiProvider === prov && s.chipActive]}
                  >
                    <Text style={[s.chipText, settings.aiProvider === prov && s.chipTextActive]}>
                      {prov.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                style={s.input}
                placeholder="Model AI"
                value={settings.aiModel}
                onChangeText={(v) => setSettings((prev) => ({ ...prev, aiModel: v }))}
                autoCapitalize="none"
              />
              <TextInput
                style={s.input}
                placeholder="Masukkan API Key AI"
                value={settings.aiApiKey}
                onChangeText={(v) => { setSettings((prev) => ({ ...prev, aiApiKey: v })); setKeyStatus(null); }}
                secureTextEntry
                autoCapitalize="none"
              />
              <View style={s.row}>
                <Pressable style={[s.btnOutline, { flex: 1 }]} onPress={() => void handleCheckApiKey()} disabled={busy}>
                  <Text style={s.btnOutlineText}>Cek API Key</Text>
                </Pressable>
                <Pressable style={[s.btn, { flex: 1 }]} onPress={() => void handleSaveSettings()} disabled={busy}>
                  <Text style={s.btnText}>Simpan</Text>
                </Pressable>
              </View>
              {keyStatus && (
                <Text style={{ color: keyStatus.ok ? colors.success : colors.danger, fontSize: 13 }}>
                  {keyStatus.text}
                </Text>
              )}
            </View>

            <View style={s.card}>
              <Text style={s.cardTitle}>Backup Storage (Google Apps Script)</Text>
              <TextInput
                style={s.input}
                placeholder="URL Web App Apps Script (/exec)"
                value={settings.gasBackupUrl}
                onChangeText={(v) => { setSettings((prev) => ({ ...prev, gasBackupUrl: v })); setBackupStatus(null); }}
                autoCapitalize="none"
              />
              <TextInput
                style={s.input}
                placeholder="Kunci Rahasia Backup (opsional)"
                value={settings.gasBackupSecret}
                onChangeText={(v) => setSettings((prev) => ({ ...prev, gasBackupSecret: v }))}
                secureTextEntry
                autoCapitalize="none"
              />
              <View style={s.row}>
                <Pressable style={[s.btnOutline, { flex: 1 }]} onPress={() => void handleTestBackup()} disabled={busy}>
                  <Text style={s.btnOutlineText}>Tes Backup</Text>
                </Pressable>
                <Pressable style={[s.btn, { flex: 1 }]} onPress={() => void handleBackupAllAssessments()} disabled={busy}>
                  <Text style={s.btnText}>Backup Sekarang</Text>
                </Pressable>
              </View>
              {backupStatus && (
                <Text style={{ color: backupStatus.ok ? colors.success : colors.danger, fontSize: 13 }}>
                  {backupStatus.text}
                </Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={s.navbar}>
        {(
          [
            ['dashboard', 'Home', 'grid-outline'],
            ['karyawan', 'Karyawan', 'people-outline'],
            ['asesmen', 'NBM', 'body-outline'],
            ['ai', 'AI', 'sparkles-outline'],
            ['pengaturan', 'Setelan', 'settings-outline'],
          ] as const
        ).map(([key, label, icon]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={s.navItem}>
            <Ionicons name={icon} size={20} color={tab === key ? colors.primary : colors.muted} />
            <Text style={[s.navText, tab === key && { color: colors.primary, fontWeight: '700' }]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function QuickAction({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.quickAction, pressed && { opacity: 0.8 }]}>
      <Ionicons name={icon} size={18} color="#ffffff" />
      <Text style={s.quickActionText}>{label}</Text>
    </Pressable>
  );
}

function StatCard({
  icon,
  tone,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  tone: string;
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.statCard, pressed && { opacity: 0.85 }]}>
      <View style={[s.statIconBox, { backgroundColor: tone + '18' }]}>
        <Ionicons name={icon} size={18} color={tone} />
      </View>
      <Text style={[s.statValue, { color: tone }]}>{value}</Text>
      <Text style={s.muted}>{label}</Text>
    </Pressable>
  );
}

function StatusRow({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <View style={s.rowBetween}>
      <Text style={s.muted}>{label}</Text>
      <View style={[s.badge, { backgroundColor: ok ? colors.successBg : colors.warnBg }]}>
        <Text style={[s.badgeText, { color: ok ? colors.success : colors.warn }]}>{value}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.primaryDark,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 17, fontWeight: '800', color: '#ffffff' },
  subBrand: { fontSize: 11, color: '#cbd5e1' },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 14, gap: 12, paddingBottom: 28 },
  section: { gap: 12 },
  heroBanner: {
    backgroundColor: colors.primaryDark,
    borderRadius: 18,
    padding: 16,
    gap: 8,
  },
  heroTitle: { fontSize: 18, fontWeight: '800', color: '#ffffff' },
  heroSubtitle: { fontSize: 12, color: '#cbd5e1' },
  quickGrid: { flexDirection: 'row', gap: 8, marginTop: 6 },
  quickAction: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  quickActionText: { fontSize: 11, fontWeight: '700', color: '#ffffff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIconBox: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  statValue: { fontSize: 22, fontWeight: '800' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  empCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  toolbar: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: colors.ink },
  fabBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subCard: { backgroundColor: colors.bg, borderRadius: 12, padding: 10, gap: 6 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.ink },
  muted: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  body: { fontSize: 13, color: colors.ink, lineHeight: 20 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fff',
    color: colors.ink,
    fontSize: 14,
  },
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  btnOutline: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  btnOutlineText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.card,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.ink },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  scoreBanner: { borderRadius: 10, padding: 10 },
  scoreText: { fontWeight: '700', fontSize: 14, textAlign: 'center' },
  resetPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, backgroundColor: '#f1f5f9' },
  resetText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  segmentTabs: { flexDirection: 'row', gap: 6, backgroundColor: '#f1f5f9', padding: 4, borderRadius: 12 },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 9,
  },
  segmentTabActive: { backgroundColor: colors.primary },
  segmentTabText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  nbmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  nbmLabel: { flex: 1, fontSize: 12, color: colors.ink, paddingRight: 8 },
  nbmChoices: { flexDirection: 'row', gap: 4 },
  nbmPill: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nbmPillText: { fontSize: 12, color: colors.ink, fontWeight: '600' },
  nbmPillTextActive: { color: '#fff' },
  navbar: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 6,
  },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navText: { fontSize: 11, color: colors.muted },
});
