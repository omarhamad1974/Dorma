import { describe, it, expect } from 'vitest';
import { opensWhatsApp, waIcon, waIconMode } from '../src/studio/waicon.js';

const cfg = (v?: string) => ({ motion: { deco: { waIcon: v } } });
const wa = { type: 'whatsapp', target: '' };

describe('WhatsApp icon on buttons', () => {
  it('knows what opens WhatsApp', () => {
    expect(opensWhatsApp(wa)).toBe(true);
    for (const target of ['https://wa.me/201000000000', 'https://api.whatsapp.com/send?phone=1', 'https://www.whatsapp.com/x', ' https://wa.me?text=a'])
      expect(opensWhatsApp({ type: 'url', target })).toBe(true);
    for (const target of ['https://example.com/wa.me', 'https://notwa.me/1', 'https://wa.me.example.com', ''])
      expect(opensWhatsApp({ type: 'url', target })).toBe(false);
    expect(opensWhatsApp({ type: 'call', target: '1' })).toBe(false);
    expect(opensWhatsApp({ type: 'page', target: 'wa.me' })).toBe(false);
    expect(opensWhatsApp(null)).toBe(false);
  });
  it('is on by default, also for older saves, and follows the switch', () => {
    expect(waIcon({}, wa)).toContain('<svg');
    expect(waIcon(cfg(''), wa)).not.toContain('wa-green');
    expect(waIcon(cfg('green'), wa)).toContain('wa-green');
    expect(waIcon(cfg('off'), wa)).toBe('');
    expect(waIcon(cfg(''), { type: 'call' })).toBe('');
    expect(waIconMode(cfg('nonsense'))).toBe('');
  });
});
