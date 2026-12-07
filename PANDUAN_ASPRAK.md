# Panduan Asprak — Merawat & Memvalidasi Klinik UAS Alpro MIK

Panduan ringkas ini disusun agar asprak lain (tanpa latar belakang developer) bisa menambah soal, memeriksa kebenaran kunci jawaban, dan mengukur apakah web ini benar-benar membantu mahasiswa MIK.

---

## 1. Cara Menambah atau Mengedit Materi / Soal (Tanpa Sentuh Kode UI)

Seluruh teks materi dan latihan tersimpan di dua file teks berformat JSON:
- `data/modules.json` — isi 4 pilar utama (`searching`, `sorting`, `strategies`, `coding`).
- `data/uas-tryout.json` — isi Simulasi 4 Soal UAS.

### Cara tercepat lewat browser GitHub (tanpa install apa-apa):
1. Buka repository GitHub proyek ini, klik folder `data/`, lalu klik `modules.json` atau `uas-tryout.json`.
2. Klik ikon pensil (**Edit this file**).
3. Salin salah satu blok soal di dalam `"drills"` (atau `"parts"` pada tryout), lalu tempel tepat di bawahnya (jangan lupa tanda koma `,` pemisah antar objek).
4. Pastikan:
   - Gunakan `id` yang unik (misalnya `"search-d4"`).
   - Semua skenario klinis/rumah sakit memakai angka rekaan dan mencantumkan keterangan **`Data Fiktif`**.
   - Jangan menyalin mentah kalimat slide dosen; tulis ulang dengan kalimat sendiri.
   - `correctIndex` dihitung mulai dari `0` (`0` = opsi A, `1` = opsi B, `2` = opsi C, `3` = opsi D).
5. Klik **Commit changes**. Jika terhubung ke Vercel, situs live otomatis terbarui dalam ~30 detik.

### Cara cek kebenaran kunci jawaban (jika mengedit di laptop):
Jalankan perintah ini di terminal (Zsh):
```zsh
python3 scripts/verify_all.py
node --test scripts/test_algorithms.mjs
```
Skrip tersebut otomatis mengeksekusi setiap kode Python di JSON dan menghitung ulang kunci Searching, Sorting, Knapsack, dan Kartu.

> **Catatan Cache Offline:** Jika kamu menambah materi baru, ubah `CACHE_NAME` di `sw.js` dari `'alpro-mik-v1'` menjadi `'alpro-mik-v2'` agar HP mahasiswa otomatis mengunduh pembaruan saat sedang online.

---

## 2. Cara Memvalidasi Kebutuhan Nyata (Biaya Super Rendah: 3 Polling WA)

Kirim 3 polling singkat (masing-masing 10 detik untuk diklik mahasiswa) di grup WA kelas sebelum/sesudah membagikan link:

1. **Cek Perangkat & Sinyal:**
   *"Kalau lagi latihan Alpro di luar jam lab, biasanya kalian buka pakai apa?"*
   - HP (sinyal/kuota kadang putus-putus)
   - HP (Wi-Fi lancar)
   - Laptop
2. **Cek Titik Paling Membingungkan untuk 4 Soal UAS:**
   *"Dari 4 materi UAS ini, mana yang paling bikin ragu kalau harus ngerjain di kertas?"*
   - Searching (hitung `mid` Binary Search / kondisi berhenti)
   - Sorting (bedain Pass 1–2 Selection vs Insertion vs Bubble)
   - Strategi (Greedy vs Tabel DP Audit RME / Kartu)
   - Mini-Kode Python (trace loop/fungsi & jenis error)
3. **Cek Istilah MIK yang Sudah Akrab:**
   *"Istilah mana yang sudah paling akrab buat kalian di semester ini?"*
   - Nomor RM & Lama Rawat (LOS)
   - BOR / AvLOS / TOI
   - Audit Berkas RME & Kode ICD-10

---

## 3. Cara Mengukur Apakah Web Ini Benar-Benar Membantu

Karena web ini sengaja **tanpa login dan tanpa pelacak/analitik backend**, gunakan kombinasi 2 pengukuran ringan berikut:

### A. Template Google Form Anonim (2 Pertanyaan, Isi 30 Detik)
Buat Google Form tanpa login email dengan 2 pertanyaan ini setelah sesi latihan:
1. *"Setelah mencoba Klinik UAS Alpro MIK, seberapa siap kamu menghadapi 4 tipe soal UAS?"* (Skala 1 = Masih bingung sekali, 5 = Sudah kebayang langkahnya)
2. *"Bagian mana yang paling membantu atau masih membingungkan?"* (Jawaban singkat opsional)

### B. Checklist Observasi Asprak di Kelas (5 Menit Awal Praktikum)
- [ ] Berapa persen mahasiswa berhasil menyelesaikan **Latihan 1 (`search-d1`) dalam < 5 menit** tanpa bertanya teknis pemakaian web?
- [ ] Apakah pertanyaan mahasiswa bergeser dari *"aku nggak ngerti mulai dari mana / error ini kenapa"* menjadi pertanyaan logika spesifik (misal *"kenapa Pass 2 Insertion Sort angka belakangnya belum geser?"*)?
- [ ] Apakah ada siswa yang membuka halaman dalam mode offline/sinyal lemah di kelas tanpa macet?
