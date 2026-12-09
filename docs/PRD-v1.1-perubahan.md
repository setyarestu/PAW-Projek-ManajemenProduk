# Catatan Perubahan PRD - Asisten Deskripsi Acara Berbasis AI

**Penulis:** Restu Setya Nugroho (20240140228)
**Dari versi:** v1.0 (18/10/2026) **ke versi:** v1.1 (9/12/2026)

## 1. Penambahan fitur: Tanya AI seputar acara

| ID | Isi |
|---|---|
| US-09 | Sebagai panitia seminar (Rina), aku mau bertanya ke AI soal jadwal, lokasi, pembicara, dan ide promosi acara, supaya tidak perlu mencari datanya satu per satu. |
| AC US-09 | Given ada acara tersimpan atau sedang diisi di form, when aku mengirim pertanyaan di kolom Tanya AI, then balasan tampil memakai data acara tersebut. Given pesan kosong, lebih dari 500 karakter, atau berisi upaya prompt injection, when dikirim, then ditolak dengan pesan error. |
| F-09 | Chat Tanya AI (endpoint POST /api/acara/chat, validasi lewat middleware validateChatInput). Prioritas: Could. Alasan: nilai tambah, tetapi alur inti (F-01 sampai F-05) tetap berjalan tanpa fitur ini. |

## 2. Penyesuaian acceptance criteria US-02

Ketika layanan Gemini gagal atau API key tidak valid, aplikasi tidak menghentikan proses. Aplikasi memakai teks deskripsi cadangan (fallback) yang disusun dari data acara, sehingga data acara tetap utuh dan fitur tidak mati. Ini sejalan dengan mitigasi risiko "Gemini API tidak tersedia" pada bagian 9 PRD.

## 3. Batasan implementasi v1.0

Data acara disimpan di memori server (in-memory), bukan di basis data, sehingga data hilang ketika server dimatikan. Pemindahan ke PostgreSQL (memakai pg) dicatat sebagai pengembangan berikutnya. Keputusan ini mengubah dependensi pada bagian 8 PRD menjadi: "basis data" diganti penyimpanan in-memory untuk versi ini.

## 4. Pengujian

Pengujian otomatis memakai Vitest dan Supertest: 6+ file tes (unit dan integration), Gemini di-mock sehingga tidak membutuhkan API key asli. Laporan ada di tugas/week11-tugas.md.