// Trộn cố định theo id để server và trình duyệt cho cùng một thứ tự.
export function seededOrder(n: number, seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) | 0;
    const j = Math.abs(h) % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (n > 1 && a.every((x, i) => x === i)) a.push(a.shift()!);
  return a;
}
