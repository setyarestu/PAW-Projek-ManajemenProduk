import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../app.js';

describe('GET /api/acara', () => {
  it('200 dan mengembalikan data berupa array', async () => {
    const res = await request(app).get('/api/acara');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe('GET /', () => {
  it('menyajikan halaman utama', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });
});

describe('route tidak dikenal', () => {
  it('404 untuk path yang tidak ada', async () => {
    const res = await request(app).get('/api/tidak-ada');
    expect(res.status).toBe(404);
  });
});