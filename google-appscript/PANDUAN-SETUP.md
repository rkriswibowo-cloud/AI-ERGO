# Panduan Setup Firebase & Backup Storage Apps Script (AI-Ergo Mobile)

## 1. Setup Firebase (Database Utama)
1. Buka [Firebase Console](https://console.firebase.google.com/) → **Add project** (misal `ai-ergo-mobile`).
2. Aktifkan **Authentication** → *Sign-in method* → **Email/Password**.
3. Aktifkan **Cloud Firestore** → *Create database* (pilih lokasi `asia-southeast2` Jakarta).
4. Tambahkan Web App (`</>`), lalu salin `firebaseConfig` ke `mobile/.env.local` (atau `mobile/eas.json`):
   - `EXPO_PUBLIC_FIREBASE_API_KEY`
   - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
   - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `EXPO_PUBLIC_FIREBASE_APP_ID`

## 2. Setup Google Apps Script (Backup Storage Sheets + Drive)
1. Buat Google Spreadsheet baru → **Extensions → Apps Script**.
2. Tempel seluruh isi [`Code.gs`](./Code.gs).
3. *(Opsional)* Tambahkan `AI_ERGO_BACKUP_SECRET` di **Project Settings → Script Properties**.
4. Klik **Deploy → New deployment → Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. Salin URL Web App (`/exec`) lalu tempel di menu **Pengaturan → Backup Storage (Apps Script)** di aplikasi mobile, atau isi `EXPO_PUBLIC_GAS_BACKUP_URL`.

## 3. Keamanan AI API Key (Tidak Ditanam di APK)
- API Key **Gemini** / **Groq** **tidak disimpan di kode maupun APK**.
- Pengguna/Admin memasukkan API key langsung di menu **Pengaturan → Konfigurasi AI**, menyimpannya secara terenkripsi di perangkat (`SecureStore`), dan dapat menguji validitas key dengan tombol **Cek API Key**.
