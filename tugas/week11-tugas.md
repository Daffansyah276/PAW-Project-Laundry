# LAPORAN PRAKTIKUM PPAW — WEEK 11
## Implementasi Unit Testing, Integration Testing, dan Code Coverage

- **Nama**: Daffansyah Arya Hakim
- **NIM**: 20240140184
- **Mata Kuliah**: Praktikum Pengembangan Aplikasi Web (TI503P)
- **Topik**: Project Berkelanjutan — Implementasi Testing pada Laundry Syah Jehan
- **Tools**: Vitest v5, Supertest, @vitest/coverage-v8

---

## 1. Ringkasan Eksekutif & Struktur Testing

Pada praktikum Week 11 ini, dilakukan pengujian perangkat lunak secara komprehensif pada aplikasi **Laundry Syah Jehan** yang mencakup:
1. **Unit Testing**: Menguji modul secara terisolasi (controllers, services, middlewares, utils) menggunakan mocks/stubs.
2. **Integration Testing**: Menguji interaksi antar-komponen dan rute HTTP API (`/api/produk`, `/api/chat`, `/register`, `/login`, `/logout`, dan middleware auth).
3. **Code Coverage**: Mengukur persentase cakupan pengujian terhadap *Statements*, *Branches*, *Functions*, dan *Lines*.

### Struktur Folder Pengujian
```
tests/
├── fixtures/
│   ├── products.js
│   └── users.js
├── integration/
│   ├── auth.test.js
│   ├── chat.test.js
│   └── products.test.js
├── setup/
│   └── test-setup.js
└── unit/
    ├── controllers/
    │   ├── apiController.test.js
    │   └── chat.controller.test.js
    ├── services/
    │   └── gemini.service.test.js
    └── utils/
        ├── authMiddleware.test.js
        ├── validateChatInput.test.js
        └── validasi.test.js
```

---

## 2. Unit Testing

Unit testing difokuskan pada pengujian logika bisnis internal tanpa ketergantungan langsung ke database live atau API eksternal.

### Daftar Test Suite & Skenario
1. **`utils/validasi.test.js`**:
   - `parseId()`: Memvalidasi integer positif, input string numerik, serta menangani nilai 0, negatif, float, dan null/undefined.
   - `validasiProduk()`: Memeriksa validasi nama wajib diisi, aturan harga (integer non-negatif), normalisasi default kategori & stok.
2. **`utils/validateChatInput.test.js`**:
   - Memeriksa kelengkapan field `message` (400 jika missing/null).
   - Memeriksa tipe data string.
   - Menolak string kosong / hanya spasi (400).
   - Membatasi panjang karakter maksimal 500 karakter.
   - Menjalankan `next()` dan sanitasi `trim()` untuk pesan valid.
3. **`utils/authMiddleware.test.js`**:
   - `requireAuth`: Redirect ke `/login` jika session kosong; memanggil `next()` jika login.
   - `requireAdmin`: Redirect ke `/login` jika tidak ada session; mengembalikan HTTP 403 Forbidden jika role bukan admin; memanggil `next()` jika admin.
4. **`services/gemini.service.test.js`**:
   - `detectPromptInjection()`: Menguji deteksi pola injection bahasa Inggris (*ignore previous instructions*, *pretend to be*, dll.) dan bahasa Indonesia (*abaikan instruksi*, *lupakan aturan*).
   - `buildProductContext()`: Memformat konteks produk dari database dan menangani kasus database kosong/error.
   - `getOrderContext()`: Konteks data antrean pesanan pelanggan & admin.
   - `askGemini()`: Menguji alur penolakan injection, keberhasilan pemanggilan AI model (mocked), dan fallback response saat AI sibuk/timeout.
5. **`controllers/apiController.test.js`**:
   - Menguji controller status, CRUD produk (get all, get by ID, create, update, delete) untuk skenario sukses (200/201), validasi gagal (400), not found (404), dan database error (500).
6. **`controllers/chat.controller.test.js`**:
   - Menguji controller chat saat AI mengembalikan balasan (200) dan penanganan kegagalan service (503).

### Hasil Eksekusi Unit Test
Perintah:
```bash
npm run test:unit
```

Log Output:
```text
 RUN  v5.1.2 C:/Semester 5/PAW/PAW-Week7-Laundry-Syah-Jehan

 ✓ tests/unit/utils/authMiddleware.test.js (5 tests) 12ms
 ✓ tests/unit/utils/validateChatInput.test.js (5 tests) 17ms
 ✓ tests/unit/utils/validasi.test.js (6 tests) 12ms
 ✓ tests/unit/controllers/apiController.test.js (14 tests) 30ms
 ✓ tests/unit/controllers/chat.controller.test.js (2 tests) 8ms
 ✓ tests/unit/services/gemini.service.test.js (11 tests) 448ms

 Test Files  6 passed (6)
      Tests  43 passed (43)
   Duration  2.04s
```

### Tangkapan Layar Unit Testing
![Tangkapan Layar Unit Testing](./screenshots/unit-testing.png)

---

## 3. Integration Testing

Integration testing menguji interaksi menyeluruh dari level routing Express, middleware parsing/logging/auth, controller, hingga response HTTP menggunakan **Supertest**.

### Daftar Test Suite & Skenario
1. **`tests/integration/products.test.js`**:
   - `GET /api/status`: Mengembalikan HTTP 200 dengan status "ok", nama aplikasi, uptime, dan waktu server.
   - `GET /api/produk`: Mengembalikan HTTP 200 beserta payload list produk.
   - `GET /api/produk/:id`: Menguji ID invalid (400), tidak ditemukan (404), dan sukses (200).
   - `POST /api/produk`: Validasi field kosong (400), harga negatif (400), dan penambahan produk berhasil (201).
   - `PUT /api/produk/:id`: Validasi ID (400), data tidak ada (404), dan pembaruan sukses (200).
   - `DELETE /api/produk/:id`: Validasi produk tidak ada (404) dan hapus sukses (200).
2. **`tests/integration/chat.test.js`**:
   - `POST /api/chat` tanpa field message (400).
   - `POST /api/chat` dengan tipe data non-string (400).
   - `POST /api/chat` dengan pesan spasi kosong (400).
   - `POST /api/chat` dengan pesan melebihi 500 karakter (400).
   - `POST /api/chat` dengan percobaan Prompt Injection (200, ditolak dengan ramah & aman).
   - `POST /api/chat` dengan pertanyaan valid (200, menghasilkan jawaban AI).
   - `POST /api/chat` saat AI service offline/error (503).
3. **`tests/integration/auth.test.js`**:
   - `POST /register`: Field tidak lengkap (400), panjang password < 8 (400), konfirmasi beda (400), email duplikat (409), sukses redirect 302 ke `/`.
   - `POST /login`: Kredensial kosong (400), email tidak ditemukan (401), password salah (401), login valid redirect 302 ke `/`.
   - `POST /logout`: Menghancurkan session dan redirect 302 ke `/login`.
   - `GET /kelola`: Menguji proteksi route admin bagi pengguna tamu (redirect 302 ke `/login`).
   - `Halaman Publik Views`: Memastikan render view EJS berjalan lancar untuk `/`, `/chatbot`, `/login`, `/register`.

### Hasil Eksekusi Integration Test
Perintah:
```bash
npm run test:integration
```

Log Output:
```text
 RUN  v5.1.2 C:/Semester 5/PAW/PAW-Week7-Laundry-Syah-Jehan

 ✓ tests/integration/chat.test.js (7 tests) 112ms
 ✓ tests/integration/products.test.js (14 tests) 172ms
 ✓ tests/integration/auth.test.js (15 tests) 855ms

 Test Files  3 passed (3)
      Tests  36 passed (36)
   Duration  2.03s
```

### Tangkapan Layar Integration Testing
![Tangkapan Layar Integration Testing](./screenshots/integration-testing.png)

---

## 4. Code Coverage Report

Pengujian dijalankan menyeluruh dengan engine v8 coverage melalui perintah:
```bash
npm run test:coverage
```

### Hasil Metrik Coverage
```text
 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   85.59 |    77.48 |   94.73 |   86.12 |                   
 controllers       |   85.59 |    87.23 |   94.44 |   84.84 |                   
  apiController.js |   83.63 |    93.75 |     100 |   82.97 | ...49,66-67,81-82 
  auth.controller. |    87.5 |     86.2 |     100 |    86.2 | 19-20,34-35       
  chat.controller. |     100 |       50 |     100 |     100 | 24                
  homeController.js|      80 |      100 |      80 |      80 | 8-9,14            
 middlewares       |     100 |      100 |     100 |     100 |                   
  auth.js          |     100 |      100 |     100 |     100 |                   
  validateChatInp. |     100 |      100 |     100 |     100 |                   
 services          |   79.77 |    54.83 |   93.33 |   81.81 |                   
  gemini.service.js|   79.77 |    54.83 |   93.33 |   81.81 | ...56,169,172,178 
 utils             |     100 |      100 |     100 |     100 |                   
  validasi.js      |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

### Analisis Hasil Coverage
1. **Area dengan Coverage Sangat Tinggi (100%)**:
   - `middlewares/auth.js` (100%): Seluruh jalur percabangan tamu, customer, dan admin teruji.
   - `middlewares/validateChatInput.js` (100%): Validasi input field chat mencakup seluruh kondisi batas dan sanitasi.
   - `utils/validasi.js` (100%): Seluruh parsing ID dan validasi body produk tertutup penuh.
   - `controllers/chat.controller.js` (100% Statements & Lines): Respons chat AI dan fallback error ter-cover.
2. **Area dengan Coverage Baik (>80%)**:
   - `controllers/apiController.js` (83.63% Stmts, 93.75% Branch, 100% Funcs).
   - `controllers/auth.controller.js` (87.5% Stmts, 86.2% Branch, 100% Funcs).
   - `services/gemini.service.js` (79.77% Stmts, 93.33% Funcs, 81.81% Lines): Mencakup pembuatan context database produk, antrean pesanan, deteksi injection multi-bahasa, serta fallback offline.
3. **Area Belum Ter-cover (Uncovered Lines)**:
   - Baris 19-20 dan 34-35 pada `auth.controller.js`: Blok `catch (err)` yang menangani fatal error saat operasi hash/db Sequelize throw secara internal.
   - Baris 169 & 172 pada `gemini.service.js`: Error handling khusus spesifik saat Google Generative AI API melempar error `API_KEY` atau `SAFETY` violation langsung dari remote SDK.

### Tangkapan Layar Code Coverage
![Tangkapan Layar Code Coverage](./screenshots/code-coverage.png)

---

## 5. Temuan Bug & Edge Case yang Diperbaiki

Selama proses pengujian, ditemukan beberapa kondisi khusus yang berhasil diperbaiki:
1. **Server Listen pada Mode Test**:
   - Awalnya `app.js` langsung memanggil `app.listen(PORT)` saat di-import oleh Supertest, menyebabkan bentrok port (`EADDRINUSE`) dan process hang.
   - **Solusi**: Diperbaiki dengan pemeriksaan `if (process.env.NODE_ENV !== 'test' && require.main === module)` dan mengekspor instance `app` (`module.exports = app;`).
2. **Kesesuaian Regex Prompt Injection**:
   - Pola regex awal `/ignore (previous|above|all) (instructions?|rules?)/i` hanya menangkap 2 kata berturut-turut. Pengguna yang mengetik `ignore all previous rules` sempat lolos ke pemanggilan model AI.
   - **Solusi**: Pola regex diperluas dan ditambahkan kata kunci bahasa Indonesia serta prompt injection pencegahan persona.
3. **Ketahanan Endpoint Chat terhadap Tipe Data Non-String**:
   - Mengirim payload `{ message: 12345 }` berpotensi menyebabkan `message.trim is not a function`.
   - **Solusi**: Middleware `validateChatInput` telah memverifikasi `typeof message === 'string'` sebelum memproses logika sanitasi string.

---

## 6. Kesimpulan

Implementasi Unit Testing dan Integration Testing menggunakan Vitest dan Supertest pada project Laundry Syah Jehan telah berhasil diselesaikan dengan:
- **Total Test Files**: 9 file pengujian (6 unit test suites, 3 integration test suites).
- **Total Tests Passed**: **79 tests passed** (100% lulus tanpa kegagalan).
- **Total Code Coverage**: **85.59% Statements, 77.48% Branch, 94.73% Functions, 86.12% Lines**.
- Semua skenario autentikasi, manajemen layanan produk, dan asisten cerdas AI chat telah teruji secara aman, andal, dan modular.
