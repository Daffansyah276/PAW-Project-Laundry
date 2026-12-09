# LAPORAN PRAKTIKUM PAW — WEEK 12

## 1. Validasi Input Server-Side
![Tangkapan Layar Uji Field Angka](screenshots/Screenshot_tugas12/uji1.png)
![Tangkapan Layar Respons Validasi](screenshots/Screenshot_tugas12/uji2.png)

## 2. Sanitasi Input
![Tangkapan Layar Input Sanitasi](screenshots/Screenshot_tugas12/sanitasi1.png)
![Tangkapan Layar Hasil Sanitasi](screenshots/Screenshot_tugas12/sanitasi2.png)

## 3. HTML Escaping
![Tangkapan Layar Uji HTML Escaping](screenshots/Screenshot_tugas12/imagehtml.png)

## 4. SQL Injection
![Tangkapan Layar Uji SQL Injection](screenshots/Screenshot_tugas12/sqlinjection.png)

## 5. Cross-Site Scripting (XSS)
![Tangkapan Layar Uji XSS](screenshots/Screenshot_tugas12/xss.png)


## Ringkasan Hasil Pengujian
| No. | Kategori Pengujian | Target Fitur / Halaman | Payload / Input Uji | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Validasi Input Server-Side | Form Pemesanan (`/pesanan/baru`) | `999999999999999999999999999999999` | **AMAN** |
| 2 | Sanitasi Input | Catatan Khusus (`/pesanan/baru`) | `Tolong dipisah <b>tes laundry</b>` & `<b>tes laundry</b>` | **PERLU PENINGKATAN** |
| 3 | HTML Escaping | Riwayat Pesanan (`/pesanan-saya`) | Perbandingan `<%= %>` vs `<%- %>` | **AMAN (Default)** |
| 4 | SQL Injection | Halaman Login (`/login`) | `' OR '1'='1` | **AMAN** |
| 5 | Cross-Site Scripting (XSS) | AI Laundry Assistant (`/chatbot`) | `<script>alert('XSS dari ' + document.cookie)</script>` | **AMAN** |

## Kesimpulan
Berdasarkan lima skenario pengujian keamanan yang telah dilakukan pada aplikasi SyahWash, aplikasi telah memiliki perlindungan dasar yang baik terhadap serangan SQL Injection, Cross-Site Scripting (XSS), dan input angka tidak valid pada sisi server. Penggunaan auto-escape (<%= %>) pada EJS berhasil mencegah eksekusi tag HTML maupun JavaScript berbahaya. Untuk peningkatan ke depannya, disarankan menambahkan sanitasi input (seperti trim() dan input filtering) di sisi backend sebelum data disimpan ke database.