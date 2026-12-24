# 🎬 Kino Flex — OkkHD

> Статический каталог фильмов и сериалов, built с Astro 7 + Tailwind 4.

---

## 📊 Quick Stats

| Metric | Value |
|--------|-------|
| **Фильмы** | 12 385 |
| **Сериалы** | 8 477 |
| **Подборки** | 27 |
| **Годы покрытия** | 1918 – 2026 |
| **Средний рейтинг (КП)** | 7.2+ |
| **Технологический стек** | Astro 7, Tailwind 4, TypeScript |

---

## 🧱 Архитектура

```mermaid
flowchart TD
    subgraph Data
        A[movies.csv] -->|parse| B[catalog.ts]
        C[serials.csv] -->|parse| B
        D[collections.csv] -->|group| B
    end
    B -->|CatalogItem[]| E[Pages]
    B -->|CatalogItem[]| F[Components]
    style Data fill:#e3f2fd,stroke:#1976d2,stroke-width:2px
    style B fill:#bbdefb,stroke:#1976d2,stroke-width:2px
```

---

## 📦 Данные

- **Формат:** CSV с поддержкой кавычек и мультистр. полей
- **Поля фильма:** id, url, ru_title, origin_title, kp_id, kp_rating, imdb_id, imdb_rating, tmdb_id, poster, backdrop, overview
- **Поля сериала:** id, url, name, ename, kp_id, kp_rating, imdb_id, imdb_rating, tmdb_id, poster, backdrop, about
- **Поля коллекций:** id, collection_title, content_type, content_id

### 🎯 Основные хелперы (catalog.ts)

| Функция | Описание |
|---------|----------|
| `getMovies()` | Возвращает все фильмы |
| `getSerials()` | Возвращает все сериалы |
| `getCollections()` | Группированные подборки |
| `topRated(n, minRating)` | Топ‑N по рейтингу |
| `newest(n, fromYear)` | Новые с 2023 года |
| `getWatchLinks(item)` | Ссылки: Кинопоиск + SakhTV.Club |
| `paginate(items)` | Пагинация по 60 элементов |

---

## 🎨 Дизайн и UI

Проект использует **Tailwind 4** с кастомными цветами для платформ:

```css
/* Примеры цветов платформ в global.css */
.platform-netflix   { color: #e50914; }
.platform-kinopoisk { color: #f5a623; }
.platform-iview      { color: #1f1f1f; }
/* и др. — см. src/styles/global.css */
```

### Схемы платформ

```mermaid
pie show votes
    "Netflix" : 12
    "Kinopoisk" : 10
    "Kinogrid" : 8
    "SakhTV.Club" : 6
    "IVI" : 5
    "Okko" : 5
    "Start" : 4
    "Premier" : 4
    "Amediateka" : 3
    " autres" : 15
```

### Карточка фильма (Card.astro)

- Обложка (poster) с fallback‑постером
- Рейтинг KP/IMDB звездами
- Заголовки на русском/английском
- Кнопки быстрого просмотра ссылок

---

## 🚀 Быстрый старт

```bash
# Клонирование
git clone https://.../okkohd.com.git
cd okkohd.com

# Установка зависимостей
npm install

# Dev-сервер
npm run dev

# Сборка
npm run build

# Деплой
npm run deploy
```

---

## 📦 Структура данных (выжимка)

**Фильм — Interstellar**

```json
{
  "id": 2,
  "kind": "movie",
  "slug": "interstellar",
  "path": "/filmy/interstellar/",
  "titleRu": "Интерстеллар",
  "titleEn": "Interstellar",
  "title": "Интерстеллар",
  "year": 2014,
  "kpId": "258687",
  "kpRating": 8.67,
  "imdbId": "tt0816692",
  "imdbRating": 8.7,
  "rating": 8.7,
  "poster": "https://...webp",
  "backdrop": "https://...webp",
  "overview": "Когда засуха...',
  "overviewShort": "Когда засуха, пыльные бури и вымирание растений...",
  "sourcePath": "/movie/interstellar-2014/"
}
```

**Сериал — House M.D.**

```json
{
  "id": 1,
  "kind": "serial",
  "slug": "house",
  "path": "/serialy/house/",
  "titleRu": "Доктор Хаус",
  "titleEn": "House M.D.",
  "title": "Доктор Хаус",
  "year": null,
  "kpId": "178710",
  "kpRating": 8.79,
  "imdbId": "tt0412142",
  "imdbRating": 8.7,
  "rating": 8.79,
  "poster": "https://...webp",
  "backdrop": "https://...webp",
  "overview": "Доктор Грегори Хаус…",
  "overviewShort": "Доктор Грегори Хаус (Хью Лори) – выдающийся врач и злой гений…",
  "sourcePath": "/show/house/"
}
```

**Подборка — Фильмы про вампиров**

```json
{
  "title": "Фильмы про вампиров",
  "slug": "filmy-pro-vampirov",
  "movies": [{...}, {...}],
  "serials": []
}
```

---

## 🛡️ Безопасность и .gitignore

- `deploy.sh` с IP‑адресом сервера **157.228.191.120** и логином `sakhtv` игнорируется
- `.env*` переменные и секретные скрипты исключены
- SSH-ключи, `*.pem`, `known_hosts` — не попадают в репозиторий
- Полный список — см. `.gitignore`

---

## 📜 Лицензия

MIT · Artem (2026)

---

## 📬 Контакты

- **GitHub:** [@your-username](https://github.com/your-username)
- **Сайт:** [okkohd.com](https://okkohd.com)
- **SakhTV.Club:** [https://sakhtv.club](https://sakhtv.club)