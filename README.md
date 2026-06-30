<div align="center">
  <!-- Ganti dengan URL Logo Anda jika ada -->
  <br>
  <h1>🕵️‍♂️ IG Unfollow Analyzer (Local)</h1>
  <p>
    <b>Pelacak Unfollower Instagram Berbasis Klien (100% Privat & Aman)</b>
  </p>
  <p>
    <i>Bandingkan riwayat akun Anda tanpa login, tanpa password, dan tanpa API pihak ketiga!</i>
  </p>
  
  [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
  [![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)](#)
  [![Client-Side](https://img.shields.io/badge/100%25-Client--Side-success)](#)
</div>

<br>

<div align="center">
  <!-- GANTI URL DI BAWAH DENGAN URL GAMBAR SCREENSHOT APLIKASI ANDA -->
  <img src="https://kurumi.id/uploads/krm_1782822881_ae64959524.png" alt="Preview Dashboard IgTracker" width="100%" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.5);">
</div>

---

## 💡 Mengapa Aplikasi Ini Ada?
Mencari tahu siapa yang berhenti mengikuti (*unfollow*) Anda di Instagram dulunya sangat berbahaya. Aplikasi pihak ketiga sering kali meminta *password* Anda (yang berujung pada pencurian akun) atau melakukan *scraping* massal (yang menyebabkan akun Anda di-*banned* oleh Instagram).

**Proyek ini memberikan solusi yang aman!** Aplikasi ini hanya bekerja sebagai mesin "pembaca" yang menganalisis file arsip data resmi yang dikirimkan oleh Instagram kepada Anda. 

Semua pemrosesan data, pemilahan JSON/HTML, dan visualisasi grafik **terjadi sepenuhnya di dalam memori browser Anda (Client-Side).** Nol byte data yang dikirim ke internet. Privasi 100% di tangan Anda.

## ✨ Fitur Utama

- 🔍 **Deteksi Unfollower Otomatis**: Ketahui secara presisi siapa yang *unfollow* Anda sejak unggahan terakhir.
- 💔 **Tidak Follow Balik (Not Following Back)**: Daftar akun yang Anda ikuti namun tidak mengikuti Anda kembali.
- 🤝 **Saling Mengikuti (Mutuals)**: Daftar akun yang memiliki interaksi mengikuti dua arah.
- 📈 **Grafik Pertumbuhan Kronologis**: Visualisasikan tren naik-turunnya *followers* dan *following* seiring berjalannya waktu.
- 📦 **Ekstrak ZIP Otomatis**: Tidak perlu repot mengekstrak file. Cukup unggah *file ZIP* asli dari Instagram, dan sistem akan mencari file yang relevan (baik format HTML maupun JSON).
- 💾 **IndexedDB Storage**: Data masa lalu Anda tersimpan dengan aman di penyimpanan lokal browser Anda sendiri.

---

## 🚀 Cara Penggunaan (Hanya 4 Langkah)

1. Buka aplikasi Instagram Anda lalu masuk ke **Settings -> Accounts Center -> Your Information and Permissions**.
2. Klik **Download your information** -> **Request a Download**.
3. Klik **Select types of information**, lalu centang *hanya* bagian **Followers and Following** (ini sangat penting agar file cepat dikirim oleh Instagram).
4. Setelah file berformat `.zip`, `.json`, atau `.html` dikirim ke email Anda, cukup **unggah ke website ini**. Selesai!

## 🛠️ Tech Stack & Arsitektur

Proyek ini dibangun murni tanpa framework rumit (Vanilla) untuk menjamin kecepatan eksekusi dan agar mudah dimodifikasi:

- **Inti**: HTML5, CSS3, Vanilla JavaScript (ES6 Modules)
- **Animasi & Interaksi**: [GSAP](https://greensock.com/gsap/) (GreenSock Animation Platform)
- **Pemrosesan File**: [JSZip](https://stuk.github.io/jszip/) (Mengekstrak file ZIP di sisi klien)
- **Visualisasi Data**: [Chart.js](https://www.chartjs.org/)
- **Ikonografi**: [Lucide Icons](https://lucide.dev/)

---

## 💻 Panduan Menjalankan Secara Lokal (Development)

Jika Anda ingin memodifikasi atau menjalankan aplikasi ini di komputer Anda:

```bash
# 1. Clone repositori ini
git clone https://github.com/kurumicodex/ig-unfollow-analyzer

# 2. Masuk ke dalam direktori
cd ig-unfollow-analyzer

# 3. Jalankan server lokal (opsional, karena file HTML bisa langsung dibuka)
# Anda bisa menggunakan Live Server di VSCode, atau:
npx serve .
```

## 🤝 Kontribusi
Bugs, ide fitur, maupun Pull Requests sangat terbuka lebar. Silakan buka *Issues* untuk berdiskusi terlebih dahulu sebelum melakukan perubahan besar.

## 📄 Lisensi
[MIT](https://choosealicense.com/licenses/mit/) - Bebas untuk digunakan, dimodifikasi, dan didistribusikan ulang.
