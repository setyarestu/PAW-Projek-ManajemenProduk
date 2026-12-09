import { describe, it, expect } from 'vitest';
import ejs from 'ejs';

const input = '<b>apa gitu</b><img src=x onerror=alert(1)>';

describe('Perbandingan escaping EJS', () => {
  it('<%= %> meng-escape tag HTML (aman)', () => {
    const out = ejs.render('<%= input %>', { input });
    expect(out).not.toContain('<b>');
    expect(out).toContain('&lt;b&gt;');
  });

  it('<%- %> mengeluarkan HTML mentah (berisiko)', () => {
    const out = ejs.render('<%- input %>', { input });
    expect(out).toContain('<img src=x onerror=alert(1)>');
  });
});