import { it, expect } from 'vitest';
import { initApp, BookSource, AsyncState } from '../src/loading';
import { parseBookList } from '../src/api';
import { Book } from '../src/task1-types';

it("парсит валидный список", () => {
  const dto = { id: "b-101", title: "Солярис", author: "Станислав Лем", year: 1961, rating: 5 };
  const valid = [dto];
  const result = parseBookList(valid);
  
  expect(result).toHaveLength(1);
  expect(result[0].id).toBe("b-101");
  expect(result[0].authors).toEqual(["Станислав Лем"]);
});

it("выбрасывает ошибку для повреждённой записи", () => {
  const dto = { id: "b-101", title: "Солярис", author: "Станислав Лем", year: 1961, rating: 5 };
  const damaged = [dto, { ...dto, id: "b-102", author: null }];
  
  expect(() => parseBookList(damaged)).toThrow("books[1].author");
});

it("показывает успешную загрузку", async () => {
  const states: AsyncState<Book[]>[] = [];
  const book: Book = { id: "local-1", title: "Солярис", authors: ["Станислав Лем"] };
  const source: BookSource = { load: async () => [book] };

  await initApp(source, state => states.push(state));

  expect(states).toEqual([
    { status: "loading" },
    { status: "success", data: [book] },
  ]);
});

it("показывает пустой каталог после успешной загрузки", async () => {
  const states: AsyncState<Book[]>[] = [];
  const source: BookSource = { load: async () => parseBookList([]) };

  await initApp(source, state => states.push(state));

  expect(states).toEqual([
    { status: "loading" },
    { status: "success", data: [] },
  ]);
});

it("показывает ошибку при отказе источника", async () => {
  const states: AsyncState<Book[]>[] = [];
  const source: BookSource = { 
    load: async () => { throw new Error("Источник недоступен"); } 
  };

  await initApp(source, state => states.push(state));

  expect(states).toEqual([
    { status: "loading" },
    { status: "error", message: "Источник недоступен" },
  ]);
});