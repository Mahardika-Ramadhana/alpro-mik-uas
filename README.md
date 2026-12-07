# Klinik UAS Alpro MIK

Web latihan mikro-interaktif (PWA offline-first, tanpa backend, tanpa login) untuk membantu mahasiswa Manajemen Informasi Kesehatan (MIK) memahami logika 4 soal UAS Algoritma & Pemrograman:
1. **Searching** (Linear Search vs Binary Search)
2. **Sorting** (Selection, Insertion, Bubble, dan Merge Sort)
3. **4 Strategi Algoritma** (Brute Force, Greedy, Divide & Conquer, Dynamic Programming — termasuk simulasi Audit RME 0/1 Knapsack, Permainan Kartu, dan Penjadwalan Tugas)
4. **Mini-Pemrograman Python, Tracing & Debugging** (PRIMM Predict, 2D Parsons Problem ramah HP, jenis error, dan boundary test case)
5. **Simulasi Tenang 4 Soal Mirip UAS**

## Sumber Materi & Batasan
- Disusun ulang secara orisinal dari materi kuliah Algoritma dan Pemrograman oleh **Dr. Muhammad Fakhrurrifqi, S.Kom., M.Cs.**
- Seluruh contoh kasus pasien, nomor RM, lama rawat, dan BOR menggunakan **Data Fiktif**.

## Verifikasi Lokal
```zsh
python3 scripts/verify_all.py
node --test scripts/test_algorithms.mjs
```

Panduan perawatan materi bagi asprak tersedia di [PANDUAN_ASPRAK.md](./PANDUAN_ASPRAK.md).
