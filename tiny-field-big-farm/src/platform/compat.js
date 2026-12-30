// Small stand-ins for browsers a few years old. Loaded first.
Object.hasOwn ??= (o, k) => Object.prototype.hasOwnProperty.call(o, k);
if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { value(i) { return this[i < 0 ? this.length + i : i]; } });
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, r) {
  r = Math.min(Array.isArray(r) ? r[0] : r, Math.abs(w) / 2, Math.abs(h) / 2);
  this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};
