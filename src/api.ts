import { Book } from './task1-types';

const API_URL = 'https://6b01db7f4a8cad87bd8f527e.mockapi.io/api/books';

interface BookDTO {
  id: string;
  title: string;
  author: string;
  year: number;
  rating: number;
}

function mapFromServer(dto: BookDTO): Book {
  return {
    id: dto.id,
    title: dto.title,
    authors: [dto.author],
    year: dto.year,
    rating: dto.rating,
  };
}

function mapToServer(book: Book): BookDTO {
  return {
    id: book.id,
    title: book.title,
    author: book.authors[0] ?? '',
    year: book.year,
    rating: book.rating,
  };
}

export function parseBookList(raw: unknown): Book[] {
  if (!Array.isArray(raw)) {
    throw new Error("Ожидался массив books");
  }

  return raw.map((item, index) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`books[${index}] должен быть объектом`);
    }
    
    const obj = item as Record<string, unknown>;
    
    if (typeof obj.id !== "string") {
      throw new Error(`books[${index}].id должен быть строкой`);
    }
    if (typeof obj.title !== "string") {
      throw new Error(`books[${index}].title должен быть строкой`);
    }
    if (typeof obj.author !== "string") {
      throw new Error(`books[${index}].author должен быть строкой`);
    }
    if (obj.year !== undefined && typeof obj.year !== "number") {
      throw new Error(`books[${index}].year должен быть числом`);
    }
    if (obj.rating !== undefined && typeof obj.rating !== "number") {
      throw new Error(`books[${index}].rating должен быть числом`);
    }

    const dto = obj as unknown as BookDTO;
    return mapFromServer(dto);
  });
}

export async function fetchBooks(): Promise<Book[]> {
  const response = await fetch(API_URL);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  
  const raw: unknown = await response.json();
  return parseBookList(raw);
}

export async function saveBook(book: Book): Promise<Book> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapToServer(book)),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const dto: BookDTO = await response.json();
  return mapFromServer(dto);
}

export async function deleteBook(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/${id}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}