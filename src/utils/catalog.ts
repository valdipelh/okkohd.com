// @ts-check
import { fileURLToPath } from 'node:url';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

// Путь к src/data:
// 1) dev: рядом с модулем (src/utils/..)
// 2) build: CWD = корень проекта (astro build запускается оттуда)
function resolveDataDir(): string {
  const candidates = [
    path.resolve(fileURLToPath(new URL('../data', import.meta.url))),
    path.resolve('src/data'),
    path.resolve(process.cwd(), 'src/data'),
  ];
  for (const c of candidates) {
    if (existsSync(path.join(c, 'movies.csv'))) return c;
  }
  throw new Error('Не найден src/data/movies.csv. Проверьте cwd.');
}

const dataDir = resolveDataDir();

/**
 * CSV парсер: автоопределение разделителя (tab/comma),
 * корректная обработка кавычек.
 */
export function readCsv(filename: string): Record<string, string>[] {
  const raw = readFileSync(path.join(dataDir, filename), 'utf-8');
  const lines = raw.split(/\r?\n/);
  if (lines.length < 2) return [];

  const firstLine = lines[0];
  const sep = firstLine.includes('\t') && !firstLine.split(',').length > 12 ? '\t' : ',';

  // Разбираем CSV с учётом кавычек.
  // Поддержка многострочных полей: незакрытая кавычка → строка продолжается
  // на следующей строке физического файла.
  function parseLine(line: string): string[] {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === sep) {
          out.push(cur);
          cur = '';
        } else {
          cur += ch;
        }
      }
    }
    out.push(cur);
    return out;
  }

  const header = parseLine(firstLine);
  const result: Record<string, string>[] = [];

  let i = 1;
  while (i < lines.length) {
    let line = lines[i];
    i++;
    // Орфанные кавычки (строка из одиночной «"») — мусор в данных, пропускаем
    if (/^\s*"\s*$/.test(line)) continue;
    if (!line.trim()) continue;

    // Склеиваем многострочные поля: кавычье поле остаётся открытым
    // (нечётное число кавычек) → значение продолжается на следующих строках.
    // Физические переносы внутри кавычек сохраняются как \n (стандарт CSV).
    let open = (line.match(/"/g) || []).length % 2 === 1;
    while (open && i < lines.length) {
      const next = lines[i];
      const nq = (next.match(/"/g) || []).length;
      line += '\n' + next;
      i++;
      open = open ? (nq % 2 === 1 ? false : true) : (nq % 2 === 1);
    }

    const fields = parseLine(line);
    const row: Record<string, string> = {};
    header.forEach((h, idx) => {
      row[h] = fields[idx] !== undefined ? fields[idx].trim() : '';
    });
    result.push(row);
  }
  return result;
}

// ── Нормализация ─────────────────────────────────────────────

export interface CatalogItem {
  id: number;
  kind: 'movie' | 'serial';
  slug: string;
  path: string;
  titleRu: string;
  titleEn: string;
  title: string;
  year: number | null;
  kpId: string | null;
  imdbId: string | null;
  kpRating: number | null;
  imdbRating: number | null;
  rating: number | null;
  poster: string | null;
  backdrop: string | null;
  overview: string;
  overviewShort: string;
  sourcePath: string;
}

export interface WatchLink {
  name: string;
  short: string;
  host: string;
  color: string;
  url: string;
}

function parseRating(v: string | undefined | null): number | null {
  if (!v) return null;
  const n = parseFloat(v.replace(',', '.'));
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
}

function isValidUrl(v: string | undefined | null): string | null {
  if (!v) return null;
  const s = v.trim();
  return /^https?:\/\//i.test(s) ? s : null;
}

function truncate(text: string, max = 220): string {
  if (!text) return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max).trimEnd() + '…';
}

function extractYear(url: string): number | null {
  const m = url.match(/(19|20)\d{2}/);
  return m ? parseInt(m[0], 10) : null;
}

function slugFromUrl(url: string): string {
  // /movie/interstellar-2014/ → interstellar
  // /show/house/ → house
  const parts = url.split('/').filter(Boolean);
  // Последняя часть с годом (фильмы) или последняя часть (сериалы)
  let base = '';
  if (parts.length >= 2) {
    // Ищем часть, содержащую год, или последнюю (не-числовую)
    base = parts[parts.length - 1];
  } else if (parts.length === 1) {
    base = parts[0];
  }
  base = base
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  // Обрезаем год (2014) в конце
  base = base.replace(/-\d{4}$/, '');
  base = base.slice(0, 80).replace(/-$/, '');
  return base || 'item';
}

// Транслитерация кириллицы → латиница
const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z',
  и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh',
  щ: 'shch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
};

function translit(s: string): string {
  return s
    .split('')
    .map((ch) => (TRANSLIT[ch] !== undefined ? TRANSLIT[ch] : ch))
    .join('');
}

export function slugify(title: string): string {
  let s = translit(title.toLowerCase()).trim();
  s = s.replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  s = s.slice(0, 80).replace(/-$/, '');
  return s || 'podbor';
}

// Уникальность slug: реестр использованных slugs (судьба -2, -3)
const usedSlugs = new Set<string>();

function makeUniqueSlug(base: string, kind: 'movie' | 'serial'): string {
  const prefix = kind === 'movie' ? 'm' : 's';
  let candidate = `${prefix}-${base}`;
  let n = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${prefix}-${base}-${n}`;
    n++;
  }
  usedSlugs.add(candidate);
  return candidate;
}

export function mapCommon(row: Record<string, string>, kind: 'movie' | 'serial'): CatalogItem {
  const url = (row.url || '').trim();
  const rawSlug = slugFromUrl(url);
  const slug = makeUniqueSlug(rawSlug, kind);
  const titleRu = kind === 'movie' ? (row.ru_title || '').trim() : (row.name || '').trim();
  const titleEn = kind === 'movie' ? (row.origin_title || '').trim() : (row.ename || '').trim();
  const overview = kind === 'movie' ? (row.overview || '').trim() : (row.about || '').trim();

  const kpRating = parseRating(row.kp_rating);
  const imdbRating = parseRating(row.imdb_rating);
  const rating = kpRating ?? imdbRating;

  return {
    id: parseInt(row.id || '0', 10) || 0,
    kind,
    slug,
    path: `/${kind === 'movie' ? 'filmy' : 'serialy'}/${slug}/`,
    titleRu,
    titleEn,
    title: titleRu || titleEn,
    year: extractYear(url),
    kpId: (row.kp_id || '').trim() || null,
    imdbId: (row.imdb_id || '').trim() || null,
    kpRating,
    imdbRating,
    rating,
    poster: isValidUrl(row.poster),
    backdrop: isValidUrl(row.backdrop),
    overview,
    overviewShort: truncate(overview),
    sourcePath: url,
  };
}

// ── Ленивый кэш каталога ─────────────────────────────────────

let _movies: CatalogItem[] | null = null;
let _serials: CatalogItem[] | null = null;
let _collections: Collection[] | null = null;

export function getMovies(): CatalogItem[] {
  if (!_movies) {
    _movies = readCsv('movies.csv').map((r) => mapCommon(r, 'movie'));
  }
  return _movies;
}

export function getSerials(): CatalogItem[] {
  if (!_serials) {
    _serials = readCsv('serials.csv').map((r) => mapCommon(r, 'serial'));
  }
  return _serials;
}

export interface Collection {
  title: string;
  slug: string;
  movies: CatalogItem[];
  serials: CatalogItem[];
}

export function getCollections(): Collection[] {
  if (!_collections) {
    const rows = readCsv('collections.csv');
    const movieMap = new Map(getMovies().map((m) => [m.id, m]));
    const serialMap = new Map(getSerials().map((s) => [s.id, s]));

    const groups = new Map<string, { movies: CatalogItem[]; serials: CatalogItem[] }>();
    for (const row of rows) {
      const title = (row.collection_title || '').trim();
      if (!title) continue;
      const group = groups.get(title) || { movies: [], serials: [] };
      const id = parseInt(row.content_id, 10) || 0;
      if (row.content_type === 'movie') {
        const m = movieMap.get(id);
        if (m) group.movies.push(m);
      } else {
        const s = serialMap.get(id);
        if (s) group.serials.push(s);
      }
      groups.set(title, group);
    }

    _collections = Array.from(groups.entries()).map(([title, g]) => ({
      title,
      slug: slugify(title),
      ...g,
    }));
  }
  return _collections;
}

// ── Хелперы для страниц ──────────────────────────────────────

export function topRated(items: CatalogItem[], n = 12, minRating = 7): CatalogItem[] {
  return items
    .filter((i) => (i.rating ?? 0) >= minRating)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, n);
}

export function newest(items: CatalogItem[], n = 12, fromYear = 2023): CatalogItem[] {
  return items
    .filter((i) => (i.year ?? 0) >= fromYear)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, n);
}

export function pickRelated(items: CatalogItem[], index: number, n = 8): CatalogItem[] {
  if (index < 0 || index >= items.length) return items.slice(0, n);
  const ref = items[index];
  const rest = items.filter((_, i) => i !== index);
  const scored = rest
    .map((item) => {
      let score = 0;
      if (item.year && item.year === ref.year) score += 2;
      if (item.rating) score += item.rating / 5;
      if (item.kind === ref.kind) score += 1;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, n).map((x) => x.item);
}

export const PAGE_SIZE = 60;

export function paginate(items: CatalogItem[]): CatalogItem[][] {
  const sorted = [...items].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  const pages: CatalogItem[][] = [];
  for (let i = 0; i < sorted.length; i += PAGE_SIZE) {
    pages.push(sorted.slice(i, i + PAGE_SIZE));
  }
  return pages.length ? pages : [[]];
}

// ── Ссылки для просмотра ─────────────────────────────────────

const KP_MIRRORS = [
  { name: 'Кинопоиск', short: 'КП', host: 'kinopoisk.ru', color: '#f5a623' },
  { name: 'Кинопоиск Gold', short: 'KП Gold', host: 'kinopoisk.gold', color: '#ffd700' },
  { name: 'Кинопоиск Film', short: 'КП Film', host: 'kinopoisk.film', color: '#e74c3c' },
  { name: 'Кинопоиск GG', short: 'КП GG', host: 'kinopoisk.gg', color: '#2ecc71' },
  { name: 'Кинопоиск CX', short: 'КП CX', host: 'kinopoisk.cx', color: '#3498db' },
  { name: 'Кинопоиск VIP', short: 'КП VIP', host: 'kinopoisk.vip', color: '#8e44ad' },
  { name: 'Кинопоиск CFD', short: 'КП CFD', host: 'kinopoisk.cfd', color: '#333' },
];

export function getWatchLinks(item: CatalogItem): WatchLink[] {
  const links: WatchLink[] = [];
  const kpId = item.kpId;
  if (kpId) {
    const type = item.kind === 'movie' ? 'film' : 'series';
    for (const m of KP_MIRRORS) {
      links.push({
        ...m,
        url: `https://${m.host}/${type}/${kpId}/`,
      });
    }
  }
  links.push({
    name: 'SakhTV.Club',
    short: 'SakhTV',
    host: 'sakhtv.club',
    color: '#4ade80',
    url: getSakhTvUrl(item),
  });
  return links;
}

export function getSakhTvUrl(item: CatalogItem): string {
  const p = item.sourcePath;
  return p ? `https://sakhtv.club${p}` : 'https://sakhtv.club/';
}
