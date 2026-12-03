import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, fireEvent } from '@testing-library/react';
import { createCoffeeLoader, type CoffeeLoaderInstance } from '../src/vanilla';
import { media } from './setup';

let loader: CoffeeLoaderInstance | undefined;
afterEach(() => {
  loader?.destroy();
  loader = undefined;
  vi.useRealTimers();
});

const dialog = () => document.querySelector('[role=dialog]');
const progressbar = () => document.querySelector('[role=progressbar]');

describe('createCoffeeLoader (plain JavaScript API)', () => {
  it('injects the stylesheet once and mounts a hidden root', () => {
    loader = createCoffeeLoader();
    const second = createCoffeeLoader();
    expect(document.querySelectorAll('#lcl-styles')).toHaveLength(1);
    expect(document.getElementById('lcl-styles')!.textContent).toContain('.lcl-overlay');
    expect(document.querySelectorAll('[data-lcl-root]')).toHaveLength(2);
    expect(dialog()).toBeNull();
    second.destroy();
    expect(document.querySelectorAll('[data-lcl-root]')).toHaveLength(1);
  });

  it('start() opens, stop() closes', () => {
    const onClose = vi.fn();
    loader = createCoffeeLoader({ onClose });
    loader.start();
    expect(loader.isOpen).toBe(true);
    expect(dialog()).not.toBeNull();
    loader.stop();
    expect(loader.isOpen).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('indeterminate by default: no percentage, no aria-valuenow', () => {
    loader = createCoffeeLoader().start();
    expect(loader.progress).toBeNull();
    expect(progressbar()!.hasAttribute('aria-valuenow')).toBe(false);
    expect(document.querySelector('.lcl-percent')!.textContent).toBe('—');
  });

  it('real progress 0–100 (clamped) is reflected in the progressbar', () => {
    media.reduce = true; // levels jump instead of easing
    loader = createCoffeeLoader().start({ progress: 0 });
    act(() => void loader!.setProgress(42));
    expect(progressbar()!.getAttribute('aria-valuenow')).toBe('42');
    act(() => void loader!.setProgress(250));
    expect(progressbar()!.getAttribute('aria-valuenow')).toBe('100');
    act(() => void loader!.setProgress(null));
    expect(progressbar()!.hasAttribute('aria-valuenow')).toBe(false);
  });

  it('progress=100 alone is NOT success (rule 2)', () => {
    loader = createCoffeeLoader().start({ progress: 100 });
    expect(loader.status).toBe('loading');
    expect(document.querySelector('.lcl-check')).toBeNull();
  });

  it('succeed() → coffee ready → onComplete → auto close', async () => {
    media.reduce = true;
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const onClose = vi.fn();
    loader = createCoffeeLoader({ duration: 300, onComplete, onClose }).start({ progress: 60 });
    act(() => void loader!.succeed());
    expect(loader.status).toBe('success');
    expect(document.querySelector('.lcl-check')).not.toBeNull();
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(loader.isOpen).toBe(false);
  });

  it('fail() shows Retry / Close when callbacks are given', () => {
    const onRetry = vi.fn();
    const onError = vi.fn();
    loader = createCoffeeLoader({ onRetry, onError, locale: 'en' }).start({ progress: 30 });
    act(() => void loader!.fail());
    expect(loader.status).toBe('error');
    expect(document.querySelector('.lcl-message')!.textContent).toBe('The machine ran into a problem');
    const buttons = [...document.querySelectorAll('.lcl-btn')].map((b) => b.textContent);
    expect(buttons).toEqual(['Retry', 'Close']);
    fireEvent.click(document.querySelectorAll('.lcl-btn')[0]);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
    fireEvent.click(document.querySelectorAll('.lcl-btn')[1]);
    expect(loader.isOpen).toBe(false);
  });

  it('onCancel adds a Cancel button; clicking it cancels and closes', () => {
    const onCancel = vi.fn();
    loader = createCoffeeLoader({ onCancel, locale: 'en' }).start();
    fireEvent.click(document.querySelector('.lcl-btn')!);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(loader.isOpen).toBe(false);
  });

  it('track(promise): success on resolve, error on reject, value passed through', async () => {
    loader = createCoffeeLoader({ closeOnComplete: false });
    await expect(loader.track(Promise.resolve(7))).resolves.toBe(7);
    expect(loader.status).toBe('success');
    await expect(loader.track(Promise.reject(new Error('x')))).rejects.toThrow('x');
    expect(loader.status).toBe('error');
  });

  it('update() changes theme live; destroy() makes the instance unusable', () => {
    loader = createCoffeeLoader().start();
    loader.update({ theme: 'cream' });
    expect(document.querySelector('.lcl-card')!.getAttribute('data-theme')).toBe('cream');
    loader.destroy();
    expect(document.querySelector('[data-lcl-root]')).toBeNull();
    expect(() => loader!.start()).toThrow();
    loader = undefined;
  });
});
