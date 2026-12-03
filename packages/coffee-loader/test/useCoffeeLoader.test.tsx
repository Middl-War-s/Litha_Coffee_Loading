import { describe, it, expect, vi } from 'vitest';
import { act, render, renderHook, screen } from '@testing-library/react';
import { CoffeeModal, initialLoaderState, loaderReducer, useCoffeeLoader, type UseCoffeeLoaderOptions } from '../src';
import { media } from './setup';

describe('loaderReducer (pure rules)', () => {
  const loading = loaderReducer(initialLoaderState, { type: 'start', progress: 10 });

  it('start opens a fresh loading', () => {
    expect(loading).toEqual({ phase: 'loading', open: true, progress: 10, message: undefined });
  });

  it('progress is clamped, NaN → indeterminate, unchanged → same object', () => {
    expect(loaderReducer(loading, { type: 'progress', progress: 140 }).progress).toBe(100);
    expect(loaderReducer(loading, { type: 'progress', progress: Number.NaN }).progress).toBeNull();
    expect(loaderReducer(loading, { type: 'progress', progress: 10 })).toBe(loading);
  });

  it('100 % is success only with autoSuccess (rule 2)', () => {
    expect(loaderReducer(loading, { type: 'progress', progress: 100 }).phase).toBe('loading');
    expect(loaderReducer(loading, { type: 'progress', progress: 100, autoSuccess: true }).phase).toBe('success');
  });

  it('succeed ends a determinate load at 100, keeps an indeterminate one without number', () => {
    expect(loaderReducer(loading, { type: 'succeed' })).toMatchObject({ phase: 'success', progress: 100 });
    const indet = loaderReducer(initialLoaderState, { type: 'start' });
    expect(loaderReducer(indet, { type: 'succeed' })).toMatchObject({ phase: 'success', progress: null });
  });

  it('fail keeps the error, cancel → cancelled', () => {
    const err = new Error('boom');
    expect(loaderReducer(loading, { type: 'fail', error: err })).toMatchObject({ phase: 'error', error: err });
    expect(loaderReducer(loading, { type: 'cancel' }).phase).toBe('cancelled');
  });

  it('results arriving after a cancel / close are ignored', () => {
    const cancelled = loaderReducer(loading, { type: 'cancel' });
    for (const a of [{ type: 'succeed' }, { type: 'fail' }, { type: 'progress', progress: 50 }, { type: 'cancel' }] as const)
      expect(loaderReducer(cancelled, a)).toBe(cancelled);
    const closed = loaderReducer(loading, { type: 'close' });
    expect(closed).toMatchObject({ open: false, phase: 'idle' });
    expect(loaderReducer(closed, { type: 'succeed' })).toBe(closed);
  });

  it('start after an error = retry with a fresh state', () => {
    const failed = loaderReducer(loading, { type: 'fail', error: 1 });
    expect(loaderReducer(failed, { type: 'start' })).toEqual({ phase: 'loading', open: true, progress: null, message: undefined });
  });
});

describe('useCoffeeLoader (hook)', () => {
  const setup = (opts: UseCoffeeLoaderOptions = {}) => renderHook((o: UseCoffeeLoaderOptions) => useCoffeeLoader(o), { initialProps: opts });

  it('starts idle and closed', () => {
    const { result } = setup();
    expect(result.current).toMatchObject({ phase: 'idle', isOpen: false, isLoading: false, progress: null, indeterminate: true });
  });

  it('loading state + progress', () => {
    const onStart = vi.fn();
    const { result } = setup({ onStart });
    act(() => result.current.start({ progress: 0 }));
    expect(result.current).toMatchObject({ phase: 'loading', isOpen: true, isLoading: true, progress: 0, indeterminate: false });
    expect(onStart).toHaveBeenCalledTimes(1);
    act(() => result.current.setProgress(55));
    expect(result.current.progress).toBe(55);
    act(() => result.current.setProgress(null));
    expect(result.current.indeterminate).toBe(true);
  });

  it('success state', () => {
    const { result } = setup();
    act(() => result.current.start({ progress: 40 }));
    act(() => result.current.succeed());
    expect(result.current).toMatchObject({ isSuccess: true, progress: 100, isOpen: true });
  });

  it('error state + onError(error) once', () => {
    const onError = vi.fn();
    const { result } = setup({ onError });
    const err = new Error('network');
    act(() => result.current.start());
    act(() => {
      result.current.fail(err);
      result.current.fail(err); // ignored: no longer loading
    });
    expect(result.current).toMatchObject({ isError: true, error: err });
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledWith(err);
  });

  it('cancel: onCancel, then the window closes (or stays with closeOnCancel: false)', () => {
    const onCancel = vi.fn();
    const onClose = vi.fn();
    const { result, rerender } = setup({ onCancel, onClose });
    act(() => result.current.start());
    act(() => result.current.cancel());
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ isCancelled: true, isOpen: false });

    rerender({ onCancel, onClose, closeOnCancel: false });
    act(() => result.current.start());
    act(() => result.current.cancel());
    expect(result.current).toMatchObject({ isCancelled: true, isOpen: true });
  });

  it('track(): success on resolve, error on reject, ignores a run cancelled meanwhile', async () => {
    const { result } = setup();
    await act(async () => {
      await expect(result.current.track(Promise.resolve('ok'))).resolves.toBe('ok');
    });
    expect(result.current.isSuccess).toBe(true);

    await act(async () => {
      await expect(result.current.track(Promise.reject(new Error('x')))).rejects.toThrow('x');
    });
    expect(result.current.isError).toBe(true);

    let resolveLate!: (v: number) => void;
    const late = new Promise<number>((r) => (resolveLate = r));
    let tracked!: Promise<number>;
    act(() => {
      tracked = result.current.track(late);
    });
    act(() => result.current.cancel());
    await act(async () => {
      resolveLate(1);
      await tracked;
    });
    expect(result.current.isCancelled).toBe(true);
  });

  it('actions are stable between renders (safe in useEffect deps)', () => {
    const { result } = setup();
    const { start, succeed, fail, cancel, close } = result.current;
    act(() => result.current.start({ progress: 10 }));
    act(() => result.current.setProgress(20));
    expect(result.current.start).toBe(start);
    expect(result.current.succeed).toBe(succeed);
    expect(result.current.fail).toBe(fail);
    expect(result.current.cancel).toBe(cancel);
    expect(result.current.close).toBe(close);
  });

  it('end callback: with <CoffeeModal {...modalProps}/>, succeed → onComplete → closes', async () => {
    media.reduce = true;
    vi.useFakeTimers();
    const onComplete = vi.fn();
    const onClose = vi.fn();
    let ctl!: ReturnType<typeof useCoffeeLoader>;
    function App() {
      ctl = useCoffeeLoader({ onComplete, onClose });
      return <CoffeeModal {...ctl.modalProps} duration={300} />;
    }
    render(<App />);
    act(() => ctl.start({ progress: 30 }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    act(() => ctl.succeed());
    await act(async () => {
      vi.advanceTimersByTime(400);
    });
    vi.useRealTimers();
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(ctl.isOpen).toBe(false);
  });
});
