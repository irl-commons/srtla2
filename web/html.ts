// Write HTML as a list of lines.

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" };

export function escapeText(value: string): string {
  return value.replace(/[&<>]/g, (sign) => ENTITIES[sign] ?? sign);
}

export function escapeAttribute(value: string): string {
  return value.replace(/[&<>"']/g, (sign) => ENTITIES[sign] ?? sign);
}

export function wrap(opening: string, lines: string[], tag: string): string[] {
  return [opening, ...lines.map((line) => `  ${line}`), `</${tag}>`];
}

export function link(target: string, label: string): string {
  return `<a href="${escapeAttribute(target)}">${escapeText(label)}</a>`;
}
