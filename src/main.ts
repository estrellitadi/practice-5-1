import { Book } from './task1-types';
import { applyFilters, filterByAuthor, filterByMinYear } from './task3-filters';
import { createBookFromForm } from "./task4-integration";
import { filterByTitle, sortBooks } from './task5-utils';
import { BookCatalog } from './task6-classes';
import { Wishlist } from './task7-wishlist';
import { fetchBooks, saveBook, deleteBook } from './api';
import { initApp, BookSource, AsyncState } from './loading'; // <-- НОВЫЙ ИМПОРТ

// ============================================================
// 2. ПАТТЕРН СОСТОЯНИЙ (AsyncState) — теперь импортируется из loading.ts
// ============================================================

let state: AsyncState<Book[]> = { status: 'loading' };
let tempErrorMessage = '';

// ============================================================
// 3. ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ
// ============================================================

let wishlist = new Wishlist();
const savedWishlist = localStorage.getItem('wishlist');
if (savedWishlist) {
  wishlist = new Wishlist(JSON.parse(savedWishlist));
}

let catalog = new BookCatalog('main', []);

const bookList = document.querySelector('#bookList') as HTMLDivElement;
const wishlistContainer = document.querySelector('#wishlistContainer') as HTMLDivElement;
const form = document.querySelector('#bookForm') as HTMLFormElement;
const filterBtn = document.querySelector('#applyFilters') as HTMLButtonElement;
const authorInput = document.querySelector('#filterAuthor') as HTMLInputElement;
const yearInput = document.querySelector('#filterYear') as HTMLInputElement;
const errorMessageEl = document.querySelector('#errorMessage') as HTMLDivElement;
const searchInput = document.querySelector('#searchInput') as HTMLInputElement;
const sortBySelect = document.querySelector('#sortBy') as HTMLSelectElement;

// ============================================================
// 4. СОЗДАНИЕ КАРТОЧКИ
// ============================================================

function createBookCard(book: Book): HTMLDivElement {
  const card = document.createElement('div');
  card.className = 'book-card';

  const titleEl = document.createElement('h3');
  titleEl.textContent = `${book.title} — ${book.authors.join(', ')}${book.year ? `, ${book.year}` : ''}`;
  card.append(titleEl);

  if (book.rating !== undefined) {
    const ratingEl = document.createElement('p');
    ratingEl.textContent = `Рейтинг: ${book.rating}`;
    card.append(ratingEl);
  }

  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = 'Удалить';
  deleteBtn.addEventListener('click', async () => {
    if (state.status !== 'success') return;
    const rest = state.data.filter((b) => b.id !== book.id);
    try {
      await deleteBook(book.id);
      catalog.removeBook(book.id);
      state = { status: 'success', data: rest };
      render();
    } catch (error) {
      showTemporaryError(error);
    }
  });
  card.append(deleteBtn);

  const favBtn = document.createElement('button');
  favBtn.textContent = wishlist.has(book.id) ? '❤️ В избранном' : '🤍 В избранное';
  favBtn.addEventListener('click', () => {
    wishlist.toggle(book.id);
    localStorage.setItem('wishlist', JSON.stringify(wishlist.getFavoriteIds()));
    render();
  });
  card.append(favBtn);

  return card;
}

// ============================================================
// 5. ФУНКЦИЯ PUBLISH (ПРАКТИКА 5.1 — 4 строки)
// ============================================================

function publish(next: AsyncState<Book[]>) {
  state = next;
  if (next.status === "success") catalog = new BookCatalog("main", next.data);
  render();
}

// ============================================================
// 6. ОТРИСОВКА (Render)
// ============================================================

function render() {
  bookList.innerHTML = '';
  wishlistContainer.innerHTML = '';
  errorMessageEl.textContent = tempErrorMessage;

  switch (state.status) {
    case 'idle':
      bookList.textContent = 'Нажмите "Загрузить", чтобы начать.';
      break;
    case 'loading':
      bookList.innerHTML = '<p style="text-align: center; font-size: 1.2em; padding: 20px;"> Загрузка данных...</p>';
      break;
    case 'success': {
      const allBooks = state.data;
      const filters: ((book: Book) => boolean)[] = [];
      if (authorInput.value.trim()) filters.push(filterByAuthor(authorInput.value.trim()));
      if (yearInput.value) filters.push(filterByMinYear(parseInt(yearInput.value, 10)));
      if (searchInput.value.trim()) filters.push(filterByTitle(searchInput.value.trim()));

      const filtered = applyFilters(allBooks, filters);
      const sorted = sortBooks(filtered, sortBySelect.value as 'year' | 'rating');

      if (sorted.length === 0) {
        bookList.textContent = 'Книги не найдены. Попробуйте изменить фильтры.';
      } else {
        sorted.forEach(book => {
          bookList.append(createBookCard(book));
        });
      }

      const favBooks = wishlist.getFavorites(catalog);
      if (favBooks.length === 0) {
        wishlistContainer.textContent = 'Пока ничего не добавлено';
      } else {
        favBooks.forEach(book => {
          wishlistContainer.append(createBookCard(book));
        });
      }
      break;
    }
    case 'error':
      bookList.innerHTML = `
        <div style="color: red; text-align: center; padding: 20px; border: 1px solid red; border-radius: 8px; margin: 20px;">
          <p>${state.message}</p>
          <button id="retryBtn" style="padding: 8px 16px; cursor: pointer; margin-top: 10px; background: #ffebee; border: 1px solid red; border-radius: 4px;">Повторить попытку</button>
        </div>
      `;
      const retryBtn = document.querySelector('#retryBtn') as HTMLButtonElement;
      if (retryBtn) {
        // ПРАКТИКА 5.1: вместо initApp() вызываем reload
        retryBtn.addEventListener('click', reload);
      }
      break;
  }
}

// ============================================================
// 7. ИСТОЧНИКИ ДАННЫХ (ПРАКТИКА 5.1)
// ============================================================

const memorySource: BookSource = {
  async load() {
    return [{ id: "local-1", title: "Солярис", authors: ["Станислав Лем"] }];
  },
};

const httpSource: BookSource = { load: fetchBooks };

// ВЫБЕРИТЕ ОДИН ИСТОЧНИК ЗДЕСЬ (для сдачи оставь httpSource)
const source: BookSource = httpSource;

// Единая функция перезагрузки — используется и при старте, и по кнопке «Повторить»
const reload = () => initApp(source, publish);

// ============================================================
// 8. ОБРАБОТЧИК ФОРМЫ
// ============================================================

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  tempErrorMessage = '';
  errorMessageEl.textContent = '';

  let newBook: Book;
  try {
    const formData = new FormData(form);
    newBook = createBookFromForm(formData);
  } catch (error) {
    showTemporaryError(error);
    return;
  }

  if (state.status !== 'success') return;

  try {
    const savedBook = await saveBook(newBook);
    catalog.addBook(savedBook);
    state = { status: 'success', data: [...state.data, savedBook] };
    form.reset();
    render();
  } catch (error) {
    showTemporaryError(error);
  }
});

// ============================================================
// 9. ФИЛЬТРЫ И СОРТИРОВКА
// ============================================================

filterBtn.addEventListener('click', render);
searchInput.addEventListener('input', render);
sortBySelect.addEventListener('change', render);

function showTemporaryError(error: unknown) {
  tempErrorMessage = error instanceof Error ? error.message : 'Произошла ошибка';
  errorMessageEl.textContent = tempErrorMessage;
  setTimeout(() => {
    tempErrorMessage = '';
    errorMessageEl.textContent = '';
  }, 3000);
}

// ============================================================
// 10. СТАРТОВЫЙ ВЫЗОВ (ПРАКТИКА 5.1)
// ============================================================

void reload();