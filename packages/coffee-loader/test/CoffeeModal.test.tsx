import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { CoffeeModal } from '../src';
import { media } from './setup';

const flushRaf = () => act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));

describe('CoffeeModal', () => {
  it('renders nothing when show=false', () => {
    render(<CoffeeModal show={false} progress={0} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is an accessible dialog labelled by the loader message', () => {
    render(<CoffeeModal show progress={10} />);
    const d = screen.getByRole('dialog');
    expect(d.getAttribute('aria-modal')).toBe('true');
    const title = document.getElementById(d.getAttribute('aria-labelledby')!);
    expect(title?.textContent).toBeTruthy();
  });

  it('moves focus in, locks scroll, then restores both on close', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { rerender } = render(<CoffeeModal show progress={10} />);
    await flushRaf();
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
    expect(document.body.style.overflow).toBe('hidden');
    rerender(<CoffeeModal show={false} progress={10} />);
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('Escape while loading → onCancel, not onClose', () => {
    const onCancel = vi.fn();
    const onClose = vi.fn();
    render(<CoffeeModal show progress={30} onCancel={onCancel} onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('Escape after loading → onClose (also with autoSuccess at 100)', () => {
    const onClose = vi.fn();
    const { rerender } = render(<CoffeeModal show progress={100} status="success" onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    rerender(<CoffeeModal show progress={100} autoSuccess onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('keeps Tab inside the dialog (SVG href elements are ignored)', () => {
    render(<CoffeeModal show progress={50} status="error" onRetry={() => {}} onClose={() => {}} />);
    const [retry, close] = screen.getAllByRole('button');
    close.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(retry);
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(close);
  });

  it('overlay click closes only after loading, and only on the overlay itself', () => {
    const onClose = vi.fn();
    const { rerender } = render(<CoffeeModal show progress={20} closeOnOverlayClick onClose={onClose} />);
    fireEvent.mouseDown(document.querySelector('.lcl-overlay')!);
    expect(onClose).not.toHaveBeenCalled();
    rerender(<CoffeeModal show progress={100} status="success" closeOnOverlayClick onClose={onClose} />);
    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.mouseDown(document.querySelector('.lcl-overlay')!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closeOnComplete: onComplete then onClose after `duration`', async () => {
    media.reduce = true;
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const onClose = vi.fn();
    render(<CoffeeModal show progress={100} status="success" duration={500} closeOnComplete onComplete={onComplete} onClose={onClose} />);
    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    vi.useRealTimers();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
