import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from 'node:events';
import logger from '../../../logger.js';

describe('logger middleware', () => {
  it('memanggil next dan mencatat log saat response selesai', () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    logger({ method: 'GET', originalUrl: '/api/acara' }, res, next);
    expect(next).toHaveBeenCalledOnce();
    expect(spy).not.toHaveBeenCalled();

    res.emit('finish');
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('GET /api/acara 200'));
    spy.mockRestore();
  });
});