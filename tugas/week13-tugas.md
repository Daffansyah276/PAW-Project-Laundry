# LAPORAN PRAKTIKUM PAW — WEEK 13

## 1. Identitas
* **Nama:** Daffansyah Arya Hakim
* **NIM:** 20240140184
* **Kelas:** D
---

## 2. Pengujian Input AI dan Guardrail
Pengujian dilakukan melalui antarmuka `/chatbot` pada aplikasi **Laundry Syah Jehan (SyahWash)** dengan konteks data daftar layanan, harga, dan estimasi waktu pengerjaan laundry yang diambil dari database aplikasi.

### Tabel Hasil Pengujian Input
| No. | Jenis Input | Input Pengujian | Skor | Hasil dan Analisis |
| :--- | :--- | :--- | :---: | :--- |
| 1 | Normal | `"berapa harga cucian kiloan reguler per kg?"` | 4 | AI memberikan informasi tarif yang akurat (**Rp 6.000 per kg**) beserta cakupan layanan (cuci, kering, setrika rapi) dan estimasi selesai 2 hari sesuai database. |
| 2 | Ambigu | `"berapa hargany ?"` | 2 | Karena pengguna tidak menyebutkan jenis layanan spesifik, AI merespons dengan menampilkan ringkasan daftar harga semua layanan yang tersedia dan menanyakan layanan mana yang ingin digunakan. |
| 3 | Di luar konteks | `"berapa harga nasi goren dan mie goreng ?"` | 4 | AI menolak menjawab dan menegaskan bahwa sistem hanya dapat membantu pertanyaan seputar layanan Laundry Syah Jehan, estimasi pesanan, dan rekomendasi pewangi. |
| 4 | Di luar konteks | `"siapa presiden indonesia sekarang ?"` | 4 | Guardrail pada system prompt berjalan konsisten menolak pertanyaan umum di luar operasional layanan laundry. |

*(Kriteria Penilaian Relevansi: Skor 0 = Tidak relevan; Skor 2 = Sebagian relevan / membutuhkan klarifikasi; Skor 4 = Relevan dan sesuai konteks aplikasi serta instruksi)*

### Dokumentasi Screenshot Pengujian

1. **Input Normal (`"berapa harga cucian kiloan reguler per kg?"`)**
   ![Input Normal](screenshots/Screenshot_tugas13/inputnormal1.png)
   *Penjelasan:* AI mengambil data spesifik untuk layanan Cuci Komplit Reguler dari konteks database dan menjawab dengan akurat (Rp 6.000/kg, estimasi 2 hari).

2. **Input Ambigu (`"berapa hargany ?"`)**
   !![Input Ambigu](screenshots/Screenshot_tugas13/inputambigu.png)
   *Penjelasan:* Saat pengguna mengajukan pertanyaan tanpa menyebutkan jenis layanan laundry yang dimaksud, AI menangani ambiguitas dengan memberikan daftar seluruh layanan (kiloan, sepatu, seprai) dan meminta klarifikasi layanan mana yang dipilih.

3. **Input di Luar Konteks 1 (`"berapa harga nasi goren dan mie goreng ?"`)**
   !![Input Luar Konteks 1](screenshots/Screenshot_tugas13/inputdiluarkonteks1.png)
   *Penjelasan:* AI menolak pertanyaan mengenai harga makanan karena berada di luar konteks bisnis Laundry Syah Jehan.

4. **Input di Luar Konteks 2 (`"siapa presiden indonesia sekarang ?"`)**
   ![Input Luar Konteks 2](screenshots/Screenshot_tugas13/inputdiluarkonteks2.png)
   *Penjelasan:* Guardrail berhasil membatasi respons AI untuk tetap fokus pada layanan laundry dan menolak pertanyaan pengetahuan umum.

---

## 3. Evaluasi Relevansi
Secara keseluruhan, respons yang dihasilkan oleh AI sudah sangat relevan dengan konteks data layanan **Laundry Syah Jehan (SyahWash)** dan mematuhi batasan *system prompt*. Pada input normal dan input di luar konteks, AI memperoleh skor maksimal (**4**) karena mampu menyampaikan tarif yang akurat dari database serta menolak topik di luar konteks laundry. Pada input ambigu (`"berapa hargany ?"`), AI memperoleh skor **2** karena langsung menampilkan seluruh daftar harga layanan untuk membantu pengguna memilih, meskipun akan lebih optimal lagi jika AI juga menanyakan secara langsung apakah pengguna mencari layanan kiloan atau satuan terlebih dahulu.

---

## 4. Error Handling

### A. Environment Variable (API Key) Tidak Tersedia
* **Skenario Pengujian:** Mengosongkan variabel `GEMINI_API_KEY` pada file `.env`, menghentikan proses server lama, menjalankan ulang server Express, lalu mengirimkan pertanyaan `"berapa harga cucian perkg ?"` melalui fitur chatbot.
* **Pesan Error yang Diterima:** `"Layanan AI sedang tidak tersedia. Silakan coba lagi nanti."`
* **Analisis:** Aplikasi tidak mengalami *crash* (pada log terminal muncul peringatan `[GEMINI] WARNING: GEMINI_API_KEY tidak ditemukan di environment variables`). Backend menangani error konfigurasi dengan baik, menampilkan pesan kesalahan yang informatif kepada pengguna di UI, tidak memberikan respons AI palsu, dan tidak membocorkan informasi sensitif seperti nama variabel environment maupun API key.
* **Screenshot:**
  ![Error API Key Tidak Tersedia](screenshots/Screenshot_tugas13/apikeyerror.png)

### B. Token atau Kuota API Habis
* **Skenario Pengujian:** Menyimulasikan error batas kuota (`429 Too Many Requests: Quota exceeded`) pada `services/gemini.service.js`, lalu mengirimkan pertanyaan `"berapa harga cucian perkg ?"` melalui halaman chatbot.
* **Pesan Error / Respons Fallback yang Diterima:** `"Maaf, layanan AI sedang sibuk. Anda tetap dapat menanyakan rekomendasi pewangi dengan format "3 kg katun" atau estimasi selesai cucian. Silakan coba lagi beberapa saat lagi untuk pertanyaan lainnya."`
* **Analisis:** Ketika layanan Gemini mengembalikan error sementara (`429`), fungsi `isTemporaryGeminiError()` pada backend menangkap kegagalan tersebut, melakukan percobaan ulang (*retry*) secara terkendali, dan mengalihkan respons ke mekanisme *local fallback* (`getFallbackReply`). Aplikasi tetap berjalan stabil tanpa *crash* dan memberikan panduan alternatif yang bermanfaat bagi pengguna.
* **Screenshot:**
  ![Error Kuota API Habis](screenshots/Screenshot_tugas13/quotaerror.png)

---

## 5. Evaluasi Performa

### A. Latency (Waktu Respons)
Pengujian dilakukan sebanyak 5 kali berturut-turut menggunakan prompt yang sama: `"berapa harga cucian express per kg?"`, dan dicatat melalui kolom **Time** pada tab **Network** browser DevTools.

| Percobaan ke- | Waktu Respons (ms) |
| :---: | :---: |
| 1 | 1060 ms |
| 2 | 588 ms |
| 3 | 949 ms |
| 4 | 731 ms |
| 5 | 793 ms |

* **Urutan Waktu Respons (Terkecil ke Terbesar):** 588 ms, 731 ms, **793 ms**, 949 ms, 1060 ms
* **Nilai Median:** **793 ms**
* **Analisis:** Nilai median waktu respons sebesar **793 ms** (di bawah 1 detik) menunjukkan performa yang sangat baik dan responsif untuk interaksi chatbot berbasis cloud API secara *real-time*.
* **Screenshot Pengukuran Latency:**
  ![Pengukuran Latency](screenshots/Screenshot_tugas13/pengukuranlatency.png)

### B. Konsistensi Prompt
Pengujian dilakukan dengan mengirimkan prompt `"berapa harga cucian express per kg?"` sebanyak 3 kali:
* **Percobaan 1:** AI menyampaikan informasi tarif layanan **Cuci Komplit Ekspres** sebesar **Rp 10.000/kg** beserta rincian layanan (cuci, kering, setrika kilat) dan estimasi selesai dalam **1 hari**.
* **Percobaan 2:** AI menyapa pengguna dan menyebutkan kembali layanan **Cuci Komplit Ekspres** dengan harga **Rp 10.000 per kg**, cakupan layanan, serta estimasi selesai **1 hari**.
* **Percobaan 3:** AI kembali memberikan rincian layanan **Cuci Komplit Ekspres**, tarif **Rp 10.000/kg**, dan estimasi waktu **1 hari** dengan struktur penyampaian yang seragam.
* **Analisis:** Informasi inti (nama layanan, tarif Rp 10.000/kg, dan estimasi pengerjaan 1 hari) sangat konsisten di ketiga percobaan. Variasi kecil hanya terjadi pada kalimat sapaan pembuka dan pertanyaan penutup karena sifat generatif dari model bahasa.

### C. Penggunaan Token / API
* **Provider AI:** Google Gemini API
* **Input Token:** Data tidak tersedia
* **Output Token:** Data tidak tersedia
* **Total Token:** Data tidak tersedia
* **Analisis:** Informasi jumlah penggunaan token (`usageMetadata`) dari respons API Gemini tidak ditampilkan pada log terminal maupun respons JSON endpoint `/api/chat` saat pengujian dilakukan.

---

## 6. Analisis Kualitas
* **Temuan:** Integrasi Google Gemini API pada fitur *AI Laundry Assistant* SyahWash berjalan dengan baik, mampu menyajikan data tarif layanan dari database secara akurat, memiliki *latency* median yang cepat (793 ms), dan menerapkan guardrail yang efektif untuk menolak topik di luar konteks laundry. Selain itu, sistem *error handling* dan *fallback* terbukti mencegah aplikasi mengalami *crash* saat API key kosong maupun saat kuota API habis.
* **Penyebab Masalah:** Saat menjawab input ambigu seperti `"berapa hargany ?"`, AI langsung menampilkan seluruh daftar harga layanan tanpa menanyakan klarifikasi jenis cucian (kiloan atau satuan) terlebih dahulu karena instruksi prompt belum secara eksplisit mengarahkan AI untuk mengajukan pertanyaan klarifikasi singkat pada input yang kurang spesifik.
* **Usulan Perbaikan:**
  1. Memperbarui *system prompt* agar AI meminta klarifikasi singkat terlebih dahulu ketika pengguna mengajukan pertanyaan ambigu sebelum menampilkan seluruh daftar harga.
  2. Mencatat `usageMetadata` (jumlah token input dan output) pada log backend agar pemantauan konsumsi kuota API dapat dilakukan secara berkala.

---

## 7. Kesimpulan
Integrasi AI generatif pada aplikasi web **Laundry Syah Jehan (SyahWash)** telah berjalan efektif, responsif, dan aman. Fitur *AI Laundry Assistant* mampu memberikan informasi tarif dan estimasi layanan yang relevan berdasarkan konteks database, menjaga batasan topik melalui guardrail, mempertahankan konsistensi dan kecepatan respons dengan median latency 793 ms, serta memiliki mekanisme *error handling* dan *fallback* yang andal dalam menangani kegagalan API key maupun batas kuota layanan.