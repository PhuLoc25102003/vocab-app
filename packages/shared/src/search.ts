/**
 * Bỏ dấu, `đ` thành `d`, chữ thường, gộp khoảng trắng: gõ "lop 6" vẫn ra "Lớp 6".
 * Cùng quy tắc với hàm SQL `search_normalize` ghi các cột `*Search` (migration add_search_columns).
 */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Chuỗi `text` có chứa `query` không, không phân biệt dấu và hoa thường. */
export function matchesSearch(text: string, query: string): boolean {
  return normalizeSearch(text).includes(normalizeSearch(query));
}

/** Chờ người dùng ngừng gõ bấy lâu mới tìm. Enter vẫn tìm ngay. */
export const SEARCH_DEBOUNCE_MS = 1000;
