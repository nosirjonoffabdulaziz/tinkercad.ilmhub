/**
 * Keeps printed labels readable on a part turned upside down (rotated 180°): every <text> is turned by a
 * further 180° about its own centre line and its anchor is mirrored, so it stays where it was printed but
 * reads the right way up. Pin names and ids never change — only how the silkscreen text is drawn.
 */
export function uprightTexts(svg: string): string {
  return svg.replace(/<text\b([^>]*)>/g, (_m, attrs: string) => {
    const num = (re: RegExp) => Number(re.exec(attrs)?.[1] ?? 0);
    const x = num(/\bx="([-\d.]+)"/);
    const y = num(/\by="([-\d.]+)"/);
    const size = num(/font-size="([-\d.]+)"/) || 5;
    const cy = Math.round((y - size * 0.35) * 100) / 100;
    let a = attrs.replace(/text-anchor="(start|end)"/, (_s, v: string) => `text-anchor="${v === 'start' ? 'end' : 'start'}"`);
    const add = `rotate(180 ${x} ${cy})`;
    const tr = /transform="([^"]*)"/.exec(a);
    a = tr ? a.replace(tr[0], `transform="${tr[1]} ${add}"`) : `${a} transform="${add}"`;
    return `<text${a}>`;
  });
}
