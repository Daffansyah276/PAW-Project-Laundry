# LAPORAN PRAKTIKUM PPAW — WEEK 14
## Implementasi Integrasi Telegram pada Aplikasi Web

- **Nama**: Daffansyah Arya Hakim
- **NIM**: 20240140184
- **Mata Kuliah**: Praktikum Pengembangan Aplikasi Web (TI503P)
- **Project**: Laundry Syah Jehan (SyahWash)
- **Tautan Repository**: https://github.com/Daffansyah276/PAW-Project-Laundry

---

## 1. Pembuatan Bot Telegram (@BotFather)

Bot Telegram dibuat melalui akun resmi `@BotFather` menggunakan perintah `/newbot`, lalu token bot disimpan secara aman di file `.env` dan tidak di-commit ke GitHub.

### Screenshot Pembuatan Bot
![Screenshot Pembuatan Bot](./screenshots/week14-botfather.png)
*(Silakan simpan screenshot percakapan dengan @BotFather sebagai `tugas/screenshots/week14-botfather.png`)*

---

## 2. Konfigurasi Environment

Kredensial Telegram disimpan pada file `.env` (mengacu pada template `.env.example`):

```env
TELEGRAM_BOT_TOKEN=<token_dari_botfather>
TELEGRAM_CHAT_ID=<chat_id_admin>
```

- `TELEGRAM_BOT_TOKEN`: Token autentikasi bot dari `@BotFather`.
- `TELEGRAM_CHAT_ID`: ID chat Telegram admin yang diizinkan menerima notifikasi otomatis dan menjalankan command administratif.
- File `.env` sudah terdaftar di `.gitignore` sehingga kredensial rahasia tidak ikut terunggah ke repository GitHub.

---

## 3. Arsitektur Integrasi & Prinsip DRY

1. **Shared Business Logic (`services/laundry.service.js` & `utils/format.js`)**:
   - Fungsi `formatRupiah`, `formatTanggal`, `calculateOrderTotal`, `getLayananSummary`, `getActiveOrdersSummary`, `findOrderByCode`, dan `updateOrderStatus` digunakan bersama oleh **web controller** (`controllers/pesanan.controller.js`) dan **Telegram Bot** (`services/telegram.service.js`) untuk menghindari duplikasi kode (prinsip DRY).
2. **Notifikasi Otomatis Terhubung ke Proses Bisnis**:
   - Saat pelanggan membuat pesanan baru (`POST /pesanan` di `pesananController.create`), setelah data tersimpan ke PostgreSQL, backend memanggil `sendNewOrderNotification(pesanan)` secara non-blocking (`Promise.allSettled`) untuk mengirim rincian pesanan ke Telegram admin.
   - Saat admin mengubah status pesanan (`POST /admin/pesanan/:id/status`), backend memanggil `sendOrderStatusNotification(pesanan, status)`.
3. **Long Polling (`telegramService.startPolling()`)**:
   - Dijalankan otomatis saat server Express aktif di `app.js` (hanya 1 proses polling aktif, dilengkapi penanganan `SIGINT`/`SIGTERM` dan guard agar tidak berjalan saat mode `test`).

---

## 4. Implementasi Bot Command

Daftar command yang tersedia pada bot:
- `/start` atau `/help`: Menampilkan panduan penggunaan bot dan status akses chat.
- `/stok` atau `/layanan`: Mengambil daftar layanan, tarif, dan ketersediaan stok langsung dari database PostgreSQL.
- `/pesanan` *(Khusus Admin)*: Menampilkan antrean pesanan laundry yang masih aktif.
- `/ringkasan` *(Khusus Admin)*: Menampilkan ringkasan jumlah layanan, pesanan aktif, siap ambil, dan estimasi omzet.
- `/cek <kode>` *(Khusus Admin)*: Melihat detail pesanan berdasarkan kode (contoh: `/cek LND-123456-789`).
- `/status <kode> <status_baru>` *(Khusus Admin)*: Memperbarui status pesanan langsung dari Telegram dan mengirim notifikasi ke pelanggan.

### Screenshot Notifikasi Pesanan Baru (Web → Telegram)
![Screenshot Notifikasi Telegram](./screenshots/week14-notifikasi.png)
*(Silakan simpan screenshot pesanan baru dari web dan notifikasi yang masuk di Telegram sebagai `tugas/screenshots/week14-notifikasi.png`)*

### Screenshot Bot Command & Respons
![Screenshot Bot Command](./screenshots/week14-command.png)
*(Silakan simpan screenshot command `/start`, `/stok`, `/pesanan`, `/ringkasan` di Telegram sebagai `tugas/screenshots/week14-command.png`)*

---

## 5. Pengujian Integrasi

| No. | Skenario Pengujian | Hasil | Keterangan |
| :---: | --- | :---: | --- |
| 1 | Jalankan server (`npm run dev`) dengan `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` valid | **Berhasil** | Log `[Telegram] Long Polling Bot Telegram aktif.` muncul dan bot siap menerima perintah. |
| 2 | Buat pesanan baru melalui web `/pesanan/baru` | **Berhasil** | Pesanan tersimpan ke database dan notifikasi rincian pesanan langsung masuk ke Telegram admin. |
| 3 | Kirim `/stok`, `/pesanan`, `/ringkasan` di Telegram | **Berhasil** | Bot merespons dengan data aktual dari database PostgreSQL. |
| 4 | Kirim command admin (`/pesanan`) dari Chat ID non-admin | **Berhasil** | Bot menolak akses dengan pesan *"Akses ditolak. Perintah administratif ini hanya dapat digunakan oleh admin yang diizinkan."* |
| 5 | Simulasi pengiriman notifikasi Telegram gagal (token salah / jaringan putus) | **Berhasil** | Proses bisnis web (`POST /pesanan`) tetap berhasil menyimpan pesanan tanpa crash (`Promise.allSettled` + `try/catch` di `sendMessage`). |
