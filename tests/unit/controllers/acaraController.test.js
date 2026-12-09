import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import { createRequire } from 'node:module';

const nodeRequire = createRequire(import.meta.url);
const servicePath = nodeRequire.resolve('../../../services/gemini.service.js');
const serviceStub = {
  generateDeskripsiAcara: vi.fn(),
  tanyaAiPerihalAcara: vi.fn(),
};

const buatRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

const acara = {
  judul: 'Seminar AI',
  tanggal: '2026-12-05',
  lokasi: 'Auditorium',
  pembicara: 'Dr. Andi',
  target_peserta: 'Mahasiswa',
};

let controller;

beforeAll(() => {
  nodeRequire.cache[servicePath] = {
    id: servicePath, filename: servicePath, loaded: true, exports: serviceStub,
  };
});
afterAll(() => { delete nodeRequire.cache[servicePath]; });

beforeEach(async () => {
  vi.resetModules();               // reset state in-memory (acaraList, nextId)
  serviceStub.generateDeskripsiAcara.mockReset();
  serviceStub.tanyaAiPerihalAcara.mockReset();
  controller = await import('../../../controllers/acaraController.js');
});

describe('getAll', () => {
  it('mengembalikan daftar kosong di awal', () => {
    const res = buatRes();
    controller.getAll({}, res);
    expect(res.json).toHaveBeenCalledWith({ success: true, data: [] });
  });
});

describe('create', () => {
  it('menolak data tidak lengkap', () => {
    const res = buatRes();
    controller.create({ body: { judul: 'Saja' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('menolak body kosong', () => {
    const res = buatRes();
    controller.create({}, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('menyimpan acara, merapikan spasi, dan memberi gaya_bahasa default', () => {
    const res = buatRes();
    controller.create({ body: { ...acara, judul: '  Seminar AI  ' } }, res);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ id: 1, judul: 'Seminar AI', gaya_bahasa: 'Formal' }),
      })
    );
  });

  it('mempertahankan gaya_bahasa Santai', () => {
    const res = buatRes();
    controller.create({ body: { ...acara, gaya_bahasa: 'Santai' } }, res);
    expect(res.json.mock.calls[0][0].data.gaya_bahasa).toBe('Santai');
  });

  it('acara baru muncul di getAll', () => {
    controller.create({ body: acara }, buatRes());
    const res = buatRes();
    controller.getAll({}, res);
    expect(res.json.mock.calls[0][0].data).toHaveLength(1);
  });
});

describe('update', () => {
  it('404 jika id tidak ada', () => {
    const res = buatRes();
    controller.update({ params: { id: '99' }, body: acara }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('400 jika data tidak lengkap', () => {
    controller.create({ body: acara }, buatRes());
    const res = buatRes();
    controller.update({ params: { id: '1' }, body: { judul: 'x' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('memperbarui acara', () => {
    controller.create({ body: acara }, buatRes());
    const res = buatRes();
    controller.update({ params: { id: '1' }, body: { ...acara, judul: 'Judul Baru' } }, res);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: expect.objectContaining({ id: 1, judul: 'Judul Baru' }),
      })
    );
  });
});

describe('remove', () => {
  it('404 jika id tidak ada', () => {
    const res = buatRes();
    controller.remove({ params: { id: '99' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('menghapus acara', () => {
    controller.create({ body: acara }, buatRes());
    const res = buatRes();
    controller.remove({ params: { id: '1' } }, res);
    expect(res.json).toHaveBeenCalledWith({ success: true, message: 'Data acara berhasil dihapus.' });

    const resList = buatRes();
    controller.getAll({}, resList);
    expect(resList.json.mock.calls[0][0].data).toHaveLength(0);
  });
});

describe('generateDeskripsi', () => {
  it('400 jika data tidak lengkap dan service tidak dipanggil', async () => {
    const res = buatRes();
    await controller.generateDeskripsi({ body: {} }, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(serviceStub.generateDeskripsiAcara).not.toHaveBeenCalled();
  });

  it('mengembalikan deskripsi dari service', async () => {
    serviceStub.generateDeskripsiAcara.mockResolvedValue('Teks deskripsi');
    const res = buatRes();
    await controller.generateDeskripsi({ body: acara }, res);
    expect(serviceStub.generateDeskripsiAcara).toHaveBeenCalledWith(
      expect.objectContaining({ judul: 'Seminar AI', gaya_bahasa: 'Formal' })
    );
    expect(res.json).toHaveBeenCalledWith({ success: true, data: { deskripsi: 'Teks deskripsi' } });
  });

  it('500 jika service error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    serviceStub.generateDeskripsiAcara.mockRejectedValue(new Error('gagal'));
    const res = buatRes();
    await controller.generateDeskripsi({ body: acara }, res);
    expect(res.status).toHaveBeenCalledWith(500);
    spy.mockRestore();
  });
});

describe('chat', () => {
  it('400 jika pertanyaan kosong', async () => {
    const res = buatRes();
    await controller.chat({}, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('mengembalikan balasan dari service', async () => {
    serviceStub.tanyaAiPerihalAcara.mockResolvedValue('Jawaban');
    const res = buatRes();
    await controller.chat({ body: { message: 'Kapan?' } }, res);
    expect(serviceStub.tanyaAiPerihalAcara).toHaveBeenCalledWith(
      expect.objectContaining({ pertanyaan: 'Kapan?', daftarAcara: [], acaraAktif: null })
    );
    expect(res.json).toHaveBeenCalledWith({ success: true, data: { reply: 'Jawaban' } });
  });

  it('menerima field pertanyaan sebagai alternatif message', async () => {
    serviceStub.tanyaAiPerihalAcara.mockResolvedValue('Jawaban');
    const res = buatRes();
    await controller.chat({ body: { pertanyaan: 'Di mana?' } }, res);
    expect(serviceStub.tanyaAiPerihalAcara).toHaveBeenCalledWith(
      expect.objectContaining({ pertanyaan: 'Di mana?' })
    );
  });

  it('500 jika service error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    serviceStub.tanyaAiPerihalAcara.mockRejectedValue(new Error('gagal'));
    const res = buatRes();
    await controller.chat({ body: { message: 'Halo' } }, res);
    expect(res.status).toHaveBeenCalledWith(500);
    spy.mockRestore();
  });
});