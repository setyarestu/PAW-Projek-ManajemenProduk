import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../app.js';

const valid = {
  judul: 'Seminar Keamanan',
  tanggal: '2026-12-20',
  lokasi: 'Aula Kampus',
  pembicara: 'Dr. Budi',
  target_peserta: 'Mahasiswa',
};
const kirim = (body) => request(app).post('/api/acara').send(body);
const ambilSemua = async () => (await request(app).get('/api/acara')).body.data;

describe('Validasi input server-side', () => {
  it('menerima data valid (201)', async () => {
    const res = await kirim(valid);
    expect(res.status).toBe(201);
  });

  it('menolak field wajib kosong (400)', async () => {
    const res = await kirim({ ...valid, judul: '' });
    expect(res.status).toBe(400);
  });

  it('menolak field wajib yang hilang (400)', async () => {
    const { lokasi, ...tanpaLokasi } = valid;
    const res = await kirim(tanpaLokasi);
    expect(res.status).toBe(400);
  });

  it('menolak tipe data salah, misalnya angka pada field teks (400)', async () => {
    const res = await kirim({ ...valid, judul: 12345 });
    expect(res.status).toBe(400);
  });

  it('menolak teks yang sangat panjang (400)', async () => {
    const res = await kirim({ ...valid, judul: 'a'.repeat(5000) });
    expect(res.status).toBe(400);
  });

  it('menolak format tanggal salah (400)', async () => {
    const res = await kirim({ ...valid, tanggal: '2026-13-45' });
    expect(res.status).toBe(400);
  });

  it('menolak body bukan objek (400)', async () => {
    const res = await request(app).post('/api/acara').send([1, 2, 3]);
    expect(res.status).toBe(400);
  });

  it('menolak ID bukan angka (400)', async () => {
    const res = await request(app).delete('/api/acara/abc');
    expect(res.status).toBe(400);
  });
});

describe('Sanitasi input', () => {
  it('membuang spasi di depan dan belakang', async () => {
    await kirim({ ...valid, judul: '  Riki Ramadan  ' });
    const data = await ambilSemua();
    expect(data.some((a) => a.judul === 'Riki Ramadan')).toBe(true);
  });

  it('membuang tag HTML dan menyimpan teksnya', async () => {
    await kirim({ ...valid, judul: '<b>Tebal</b>' });
    const data = await ambilSemua();
    expect(data.some((a) => a.judul === 'Tebal')).toBe(true);
  });
});

describe('XSS', () => {
  it('menolak judul yang hanya berisi tag berbahaya', async () => {
    const res = await kirim({ ...valid, judul: '<img src=x onerror=alert(1)>' });
    expect(res.status).toBe(400);
  });

  it('script pada deskripsi tidak ikut tersimpan', async () => {
    const res = await kirim({
      ...valid,
      judul: 'Uji XSS Deskripsi',
      deskripsi: "<script>alert('XSS dari ' + document.cookie)</script>",
    });
    expect(res.status).toBe(201);
    const data = await ambilSemua();
    const item = data.find((a) => a.judul === 'Uji XSS Deskripsi');
    expect(item.deskripsi).not.toContain('<');
  });

  it('pesan chat berisi script ditolak', async () => {
    const res = await request(app)
      .post('/api/acara/chat')
      .send({ message: "<script>alert('XSS')</script>" });
    expect(res.status).toBe(400);
  });
});

describe('SQL injection pada pencarian', () => {
  it("payload ' OR '1'='1 diperlakukan sebagai teks biasa (hasil kosong)", async () => {
    const res = await request(app).get('/api/acara').query({ q: "' OR '1'='1" });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('pencarian normal tetap menemukan data', async () => {
    const res = await request(app).get('/api/acara').query({ q: 'riki' });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('parameter q berbentuk array ditolak (400)', async () => {
    const res = await request(app).get('/api/acara?q=a&q=b');
    expect(res.status).toBe(400);
  });
});

describe('Header keamanan', () => {
  it('mengirim nosniff dan CSP dasar', async () => {
    const res = await request(app).get('/');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("object-src 'none'");
  });
});