/* Database rows are the same shapes as the types, in snake_case. */
export const toSnake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
export const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
const mapKeys = (o: object, f: (k: string) => string) => Object.fromEntries(Object.entries(o).map(([k, v]) => [f(k), v]));
export const toRow = (o: object) => mapKeys(o, toSnake);
export const fromRow = <T>(o: object) => mapKeys(o, toCamel) as T;
