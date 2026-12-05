import { Book } from './task1-types';

export type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

export interface BookSource {
  load(): Promise<Book[]>;
}

export async function initApp(
  source: BookSource,
  publish: (state: AsyncState<Book[]>) => void,
): Promise<void> {
  publish({ status: 'loading' });

  try {
    const data = await source.load();
    publish({ status: 'success', data });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Неизвестная ошибка';
    publish({ status: 'error', message });
  }
}