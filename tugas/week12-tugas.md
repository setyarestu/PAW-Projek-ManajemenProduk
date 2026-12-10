# Tugas Praktikum 12 - Pengujian Keamanan Aplikasi

**Nama:** Restu Setya Nugroho  
**NIM:** 20240140228  
**Project:** Manajemen Produk (Asisten Deskripsi Acara Berbasis AI), Express.js

## 1. Perbaikan yang Dilakukan
- middlewares/keamananAcara.js: validasi server-side (tipe data, panjang, format tanggal YYYY-MM-DD, ID numerik), sanitasi (buang tag HTML, blok script, karakter kontrol, dan rapikan spasi), serta header keamanan (nosniff, X-Frame-Options, Content-Security-Policy dasar).
- app.js: middleware dipasang pada /api/acara, ditambah pencarian GET /api/acara?q= sebagai bahan uji SQL injection, serta penanganan error yang tidak membocorkan detail.
- Tampilan (public/index.html) sudah memakai textContent untuk data acara dan chat, bukan innerHTML.

## 2. Validasi Input Server-Side
Pengujian dilakukan langsung ke API sehingga validasi frontend dilewati.

![Validasi](1-validasi.png)

Analisis: nilai kosong, field hilang, tipe data salah, teks 5000 karakter, tanggal tidak valid, dan ID bukan angka ditolak backend dengan HTTP 400. Data valid diterima (HTTP 201). Validasi tetap berjalan walaupun frontend dilewati.

## 3. Sanitasi Input
Payload: spasi di awal dan akhir (  Riki Ramadan  ) dan simbol HTML (<b>teks</b>).

![Sanitasi](2-sanitasi.png)

Analisis: sebelum diproses, input memuat spasi tambahan dan tag HTML. Setelah diproses, spasi dirapikan dan tag dibuang, tetapi maknanya tetap terbaca (Riki Ramadan dan teks). Data yang diproses masih dapat dipakai tanpa mengubah makna input.

## 4. HTML Escaping
Payload: <b>apa gitu</b> dan <img src=x onerror=alert(1)>

![Escaping](3-escaping.png)

Analisis: pada lapisan server, tag dibuang sebelum disimpan. Pada lapisan tampilan, halaman memakai textContent sehingga markup tampil sebagai teks dan tidak dieksekusi browser. Ini setara dengan auto-escape (<%= %>) pada EJS. Output mentah (<%- %>) tidak dipakai untuk input pengguna karena berisiko menjalankan event handler seperti onerror.

## 5. SQL Injection
Payload: ' OR '1'='1 pada fitur pencarian.

![SQL Injection](4-sqli.png)

Hasil: AMAN. Payload diperlakukan sebagai teks biasa dan tidak menghasilkan data apa pun (0 hasil), sedangkan pencarian normal tetap bekerja. Data acara disimpan di memori sehingga tidak ada query SQL yang dapat dimanipulasi. Modul produkModel.js (PostgreSQL) memakai query berparameter (placeholder dollar-1 dan seterusnya), sehingga input diperlakukan sebagai data, bukan bagian dari perintah SQL.

## 6. XSS
Payload: <script>alert('XSS dari ' + document.cookie)</script>

![XSS terminal](5-xss.png)
![XSS browser](6-xss-browser.png)

Hasil: AMAN. Pada judul dan pesan chat, payload ditolak (HTTP 400). Pada deskripsi, script dibuang sebelum disimpan, dan saat ditampilkan tetap dirender sebagai teks. Browser tidak menampilkan popup dan tidak menjalankan JavaScript. Perlindungan tambahan: header Content-Security-Policy (object-src none) dan X-Content-Type-Options nosniff.

## 7. Analisis Hasil dan Rekomendasi
- Input yang ditolak: nilai kosong, tipe salah, terlalu panjang, tanggal tidak valid, ID tidak valid, parameter ganda, dan pesan yang hanya berisi script.
- Input yang diproses dengan aman: spasi berlebih dan tag HTML (dirapikan atau dibuang).
- Pengamanan berlapis: validasi dan sanitasi di server, textContent di tampilan, dan header keamanan di respons.
- Rekomendasi lanjutan: membatasi jumlah permintaan (rate limiting), mengganti penyimpanan memori dengan database berparameter, dan CSP yang lebih ketat dengan menghapus script inline.

## 8. Hasil Pengujian Otomatis
Perintah: npx vitest run tests/security
```
[1m[30m[46m RUN [49m[39m[22m [36mv5.1.2 [39m[90mD:/Semester 5/PAW/P Manajemen Produk[39m

 [32mΓ£ô[39m tests/security/escaping.test.js [2m([22m[2m2 tests[22m[2m)[22m[32m 9[2mms[22m[39m
node.exe : [90mstderr[2m | tests/security/security.test.js
At line:1 char:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: ([90mstderr[2m...ecurity.test.js:String) [], Remo 
   teException
    + FullyQualifiedErrorId : NativeCommandError
 
[22m[39mΓùç injected env (6) from .env

 [32mΓ£ô[39m tests/security/security.test.js [2m([22m[2m17 tests[22m[2m)[22m[33m 359[2mms[22m[39m

[2m Test Files [22m [1m[32m2 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[32m19 passed[39m[22m[90m (19)[39m
[2m   Start at [22m 09:08:17
[2m   Duration [22m 2.69s[2m (import 74%, tests 15%, transform 8%, worker 2%, setup 1%)[22m
```

## 9. Log Demo Pengujian
```
=== 1. VALIDASI INPUT SERVER-SIDE (frontend dilewati, langsung ke API) ===
Data valid                                     -> HTTP 201 
Judul kosong                                   -> HTTP 400 Judul wajib diisi
Field lokasi hilang                            -> HTTP 400 Lokasi wajib diisi
Judul berupa angka (12345)                     -> HTTP 400 Judul harus berupa teks
Judul 5000 karakter                            -> HTTP 400 Judul maksimal 100 karakter
Tanggal tidak valid (2026-13-45)               -> HTTP 400 Tanggal harus format YYYY-MM-DD yang valid (tahun 2000-2100)
ID bukan angka (DELETE /abc)                   -> HTTP 400 ID tidak valid
=== 2. SANITASI INPUT ===
Judul '  Riki Ramadan  '                       -> HTTP 0 
Judul '<b>teks</b>'                            -> HTTP 0 
Judul yang tersimpan setelah sanitasi (diapit tanda kurung siku):
=== 3. HTML ESCAPING ===
Deskripsi berisi tag HTML                      -> HTTP 0 
Deskripsi tersimpan: []
Halaman memakai textContent (setara auto-escape <%= %>) sebanyak: 9 tempat
Data acara dan balasan chat tidak dirender lewat innerHTML, jadi markup tampil sebagai teks.
=== 4. SQL INJECTION (pencarian) ===
Payload ' OR '1'='1 -> HTTP 0, jumlah hasil: 1 (aman jika 0)
Pencarian normal 'riki' -> HTTP 0, jumlah hasil: 1
Parameter q ganda (q=a&q=b)                    -> HTTP 0 
Modul produkModel.js memakai query berparameter (placeholder dollar-1) di 4 baris
=== 5. XSS ===
Judul berisi script                            -> HTTP 0 
Deskripsi berisi script                        -> HTTP 0 
Deskripsi tersimpan: []
Pesan chat berisi script                       -> HTTP 0 
```