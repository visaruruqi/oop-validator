// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { formRegistry } from './registry';

function mountWithPattern(vPattern: any, pattern: string | RegExp) {
  const mockForm = document.createElement('form');
  const el = document.createElement('input');
  el.setAttribute('name', 'url');
  document.body.appendChild(mockForm);
  mockForm.appendChild(el);

  const registerRule = vi.fn();
  const mockFormInstance = {
    registerRule,
    unregisterRule: vi.fn(),
    validate: vi.fn(),
    touch: vi.fn(),
    registerField: vi.fn(),
    unregisterField: vi.fn(),
    fields: { value: { url: { $valid: true, $invalid: false, $pristine: true, $dirty: false, $touched: false, $untouched: true, $pending: false, $error: {} } } }
  } as any;
  formRegistry.set(mockForm as HTMLFormElement, mockFormInstance);

  const binding = { value: pattern, oldValue: undefined, dir: {} as any, instance: null, modifiers: {}, arg: undefined };
  vPattern.mounted!(el, binding, {} as any, null);

  const rule = registerRule.mock.calls[0][2];

  vPattern.unmounted!(el, {} as any, {} as any, null);
  formRegistry.delete(mockForm as HTMLFormElement);
  document.body.removeChild(mockForm);

  return rule;
}

describe('v-pattern directive', () => {
  it('should keep the flags of a RegExp', async () => {
    const { vPattern } = await import('./vPattern');
    const rule = mountWithPattern(vPattern, /^https:\/\/[a-z.]+\/[a-z.\/]+$/i);
    expect(rule.isValid('https://cs.uat.freedompay.com/Freeway/Service.asmx')[0]).toBe(true);
  });

  it('should keep the flags of a /regex/flags string', async () => {
    const { vPattern } = await import('./vPattern');
    const rule = mountWithPattern(vPattern, '/^[a-z]+$/i');
    expect(rule.isValid('Freeway')[0]).toBe(true);
  });

  it.each([
    ['/^abc$/d', /^abc$/d],
    ['/^abc$/v', /^abc$/v],
  ])('should parse %s like the equivalent RegExp', async (patternString, regExp) => {
    const { vPattern } = await import('./vPattern');
    const fromString = mountWithPattern(vPattern, patternString);
    const fromRegExp = mountWithPattern(vPattern, regExp);
    expect(fromString.isValid('abc')[0]).toBe(true);
    for (const value of ['abc', 'abd', patternString]) {
      expect(fromString.isValid(value)).toEqual(fromRegExp.isValid(value));
    }
  });

  it('should stay case-sensitive without flags', async () => {
    const { vPattern } = await import('./vPattern');
    expect(mountWithPattern(vPattern, /^[a-z]+$/).isValid('Freeway')[0]).toBe(false);
    expect(mountWithPattern(vPattern, '^[a-z]+$').isValid('Freeway')[0]).toBe(false);
  });

  it('should re-register the rule when only the flags change', async () => {
    const { vPattern } = await import('./vPattern');
    const mockForm = document.createElement('form');
    const el = document.createElement('input');
    el.setAttribute('name', 'url');
    document.body.appendChild(mockForm);
    mockForm.appendChild(el);

    const registerRule = vi.fn();
    const mockFormInstance = {
      registerRule,
      unregisterRule: vi.fn(),
      validate: vi.fn(),
      touch: vi.fn(),
      registerField: vi.fn(),
      unregisterField: vi.fn(),
      fields: { value: { url: { $valid: true, $invalid: false, $pristine: true, $dirty: false, $touched: false, $untouched: true, $pending: false, $error: {} } } }
    } as any;
    formRegistry.set(mockForm as HTMLFormElement, mockFormInstance);

    vPattern.mounted!(el, { value: /^[a-z]+$/, oldValue: undefined, dir: {} as any, instance: null, modifiers: {}, arg: undefined }, {} as any, null);
    vPattern.updated!(el, { value: /^[a-z]+$/i, oldValue: /^[a-z]+$/, dir: {} as any, instance: null, modifiers: {}, arg: undefined }, {} as any, null);

    expect(registerRule).toHaveBeenCalledTimes(2);
    expect(registerRule.mock.calls[1][2].isValid('Freeway')[0]).toBe(true);

    vPattern.unmounted!(el, {} as any, {} as any, null);
    formRegistry.delete(mockForm as HTMLFormElement);
    document.body.removeChild(mockForm);
  });
});
