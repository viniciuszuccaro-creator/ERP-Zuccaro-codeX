export function encodeCsvCell(value) {
  const text = String(value ?? '');
  const safeText = /^[\t\r\n]|^\s*[=+@-]/u.test(text) ? "'" + text : text;
  return '"' + safeText.replace(/"/g, '""') + '"';
}
