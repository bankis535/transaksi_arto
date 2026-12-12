# KasFlow — Catatan Keuangan Harian & Bulanan

Aplikasi web & Progressive Web App (PWA) untuk mencatat transaksi keuangan harian dan menyusun akumulasi bulanan secara terpisah berdasarkan jenis transaksi, dengan dukungan penyimpanan ke **Google Sheets** melalui **Google Apps Script (`Code.gs`)** dan *deployment* ke **Vercel**.

## Jenis Transaksi & Aturan Perhitungan
* **Pemasukan:** Dana masuk yang menambah kas/saldo bersih (misalnya gaji, hasil penjualan, atau bonus).
* **Pengeluaran:** Dana keluar untuk konsumsi, tagihan, atau operasional.
* **Investasi (Terpisah):** Alokasi dana ke instrumen/aset investasi (seperti reksa dana, saham, emas, atau modal usaha) yang diakumulasi pada pos tersendiri agar tidak tercampur dengan biaya konsumsi.
* **Mutasi (Terpisah):** Pemindahan saldo antar rekening atau e-wallet milik sendiri (misalnya keluar dari `BRI` ke `DANA`), dihitung terpisah agar tidak memengaruhi selisih pemasukan dan pengeluaran operasional.

## Fitur Utama
* **Pencatatan Harian Lengkap:** Mencakup *timestamp* (tanggal & jam), kategori, aplikasi/rekening asal dan tujuan, penjelasan kategori, nominal, dan keterangan.
* **Tabel Harian & Rekap Bulanan:** Dilengkapi filter bulan, tanggal, kategori, pencarian kata kunci, rincian mutasi dan investasi bulanan, serta fitur **Export CSV**.
* **Sinkronisasi Google Sheets:** Otomatis mengelola tab `Transaksi_Harian` dan `Rekap_Bulanan` melalui `Code.gs`.
* **Dukungan PWA & Vercel:** Dilengkapi `manifest.json`, `sw.js`, `logo.svg`, serta injeksi *Environment Variable* `BACKEND_API_URL` saat *build* lewat `package.json`.

## Struktur File Repositori
* `index.html` — Antarmuka utama aplikasi dan logika pengelolaan transaksi harian & bulanan.
* `Code.gs` — Skrip Google Apps Script untuk membaca, menambah, menghapus, dan mengakumulasi data ke Google Sheets.
* `package.json` — Konfigurasi *build* Vercel dan penyuntikan `BACKEND_API_URL`.
* `manifest.json` & `sw.js` — Konfigurasi PWA dan *service worker*.
* `logo.svg` — Logo/ikon aplikasi.
* `README.md` — Dokumentasi repositori.

## Cara Menjalankan & Deploy ke Vercel
1. Buat Google Spreadsheet baru, buka **Extensions → Apps Script**, tempelkan isi `Code.gs`, lalu isi `SPREADSHEET_ID` sesuai ID Spreadsheet Anda.
2. Lakukan **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*) dan salin URL Web App berakhiran `/exec`.
3. Unggah seluruh file proyek ke repositori GitHub.
4. Hubungkan repositori ke **Vercel**, pastikan **Output Directory** menggunakan `dist`, dan tambahkan *Environment Variable* bernama `BACKEND_API_URL` berisi URL Web App Google Apps Script Anda.
5. Jalankan *deploy* atau *redeploy* di Vercel, lalu buka URL aplikasi di *browser*.
