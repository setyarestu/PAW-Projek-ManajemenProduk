import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'node:module';

const nodeRequire = createRequire(import.meta.url);
const generateContent = vi.fn();
class FakeGoogleGenAI {
  constructor() {
    this.models = { generateContent };
  }
}

const genaiPath = nodeRequire.resolve('@google/genai');
let service;

const acara = {
  judul: 'Seminar AI',
  tanggal: '2026-12-05',
  lokasi: 'Auditorium',
  pembicara: 'Dr. Andi',
  target_peserta: 'Mahasiswa',
};

beforeAll(async () => {
  nodeRequire.cache[genaiPath] = {
    id: genaiPath, filename: genaiPath, loaded: true,
    exports: { GoogleGenAI: FakeGoogleGenAI },
  };
  service = await import('../../../services/gemini.service.js');
});
afterAll(() => { delete nodeRequire.cache[genaiPath]; });
beforeEach(() => { generateContent.mockReset(); });
afterEach(() => { vi.unstubAllEnvs(); });

describe('generateDeskripsiAcara', () => {
  it('memakai fallback Formal jika API key tidak valid', async () => {
    const hasil = await service.generateDeskripsiAcara(acara);
    expect(hasil).toContain('Diselenggarakan kegiatan "Seminar AI"');
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('memakai fallback Santai', async () => {
    const hasil = await service.generateDeskripsiAcara({ ...acara, gaya_bahasa: 'Santai' });
    expect(hasil).toContain('Halo Mahasiswa!');
  });

  it('gaya bahasa tak dikenal dianggap Formal', async () => {
    const hasil = await service.generateDeskripsiAcara({ ...acara, gaya_bahasa: 'Lainnya' });
    expect(hasil).toContain('Diselenggarakan kegiatan');
  });

  it('mengembalikan teks dari Gemini (di-mock)', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaFake');
    generateContent.mockResolvedValue({ text: 'Deskripsi dari AI' });

    const hasil = await service.generateDeskripsiAcara(acara);

    expect(hasil).toBe('Deskripsi dari AI');
    const arg = generateContent.mock.calls[0][0];
    expect(arg.model).toBe('gemini-2.5-flash');
    expect(arg.contents).toContain('Seminar AI');
  });

  it('pindah ke gemini-2.5-flash jika model kustom gagal', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaFake');
    vi.stubEnv('GEMINI_MODEL', 'gemini-custom');
    generateContent
      .mockRejectedValueOnce(new Error('model gagal'))
      .mockResolvedValueOnce({ text: 'Dari model cadangan' });

    const hasil = await service.generateDeskripsiAcara(acara);

    expect(hasil).toBe('Dari model cadangan');
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0].model).toBe('gemini-2.5-flash');
  });

  it('memakai fallback teks jika Gemini error', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaFake');
    generateContent.mockRejectedValue(new Error('API down'));

    const hasil = await service.generateDeskripsiAcara(acara);

    expect(hasil).toContain('Diselenggarakan kegiatan');
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});

describe('tanyaAiPerihalAcara', () => {
  it('mengembalikan jawaban Gemini dan menyusun prompt dari data acara', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaFake');
    generateContent.mockResolvedValue({ text: 'Jawaban AI' });

    const hasil = await service.tanyaAiPerihalAcara({
      pertanyaan: 'Kapan acaranya?',
      daftarAcara: [{ ...acara, deskripsi: 'Deskripsi' }],
      acaraAktif: acara,
    });

    expect(hasil).toBe('Jawaban AI');
    const prompt = generateContent.mock.calls[0][0].contents;
    expect(prompt).toContain('Kapan acaranya?');
    expect(prompt).toContain('1. Judul: Seminar AI');
  });

  it('prompt menyatakan data kosong jika tidak ada acara', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'AIzaFake');
    generateContent.mockResolvedValue({ text: 'ok' });

    await service.tanyaAiPerihalAcara({ pertanyaan: 'Halo' });

    const prompt = generateContent.mock.calls[0][0].contents;
    expect(prompt).toContain('Belum ada data acara yang tersimpan.');
    expect(prompt).toContain('Tidak ada acara spesifik');
  });

  it.each([
    ['Kapan acaranya?', 'dijadwalkan pada 2026-12-05'],
    ['Di mana lokasinya?', 'berada di Auditorium'],
    ['Siapa pembicaranya?', 'Dr. Andi'],
    ['Buatkan caption', 'Jangan lewatkan'],
    ['Tampilkan semua acara', '1. Seminar AI'],
    ['Ceritakan acara', 'Ringkasan acara'],
  ])('fallback menjawab pertanyaan "%s"', async (pertanyaan, diharapkan) => {
    const hasil = await service.tanyaAiPerihalAcara({ pertanyaan, daftarAcara: [acara] });
    expect(hasil).toContain(diharapkan);
  });

  it('fallback saat tidak ada data sama sekali', async () => {
    const hasil = await service.tanyaAiPerihalAcara({ pertanyaan: 'Kapan?' });
    expect(hasil).toContain('Belum ada data acara yang tersimpan maupun');
  });

  it('fallback memprioritaskan acaraAktif', async () => {
    const hasil = await service.tanyaAiPerihalAcara({
      pertanyaan: 'Kapan?',
      daftarAcara: [acara],
      acaraAktif: { ...acara, judul: 'Workshop' },
    });
    expect(hasil).toContain('Workshop');
  });

  it('fallback daftar kosong jika hanya ada acaraAktif', async () => {
    const hasil = await service.tanyaAiPerihalAcara({
      pertanyaan: 'daftar acara',
      acaraAktif: acara,
    });
    expect(hasil).toBe('Belum ada acara tersimpan di daftar.');
  });
});