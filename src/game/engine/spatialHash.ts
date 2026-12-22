/** Uniform grid for broad-phase queries; cell arrays are recycled every frame. */
export class SpatialHash<T extends { x: number; y: number }> {
  private cells = new Map<number, T[]>();
  private used: T[][] = [];
  private free: T[][] = [];
  private readonly cell: number;

  constructor(cellSize: number) {
    this.cell = cellSize;
  }

  clear() {
    for (const arr of this.used) {
      arr.length = 0;
      this.free.push(arr);
    }
    this.used.length = 0;
    this.cells.clear();
  }

  insert(item: T) {
    const key = this.key(Math.floor(item.x / this.cell), Math.floor(item.y / this.cell));
    let arr = this.cells.get(key);
    if (!arr) {
      arr = this.free.pop() ?? [];
      this.cells.set(key, arr);
      this.used.push(arr);
    }
    arr.push(item);
  }

  /** Appends every item in cells overlapping the circle's bounding box to `out`. */
  query(x: number, y: number, r: number, out: T[]): T[] {
    const c = this.cell;
    const x1 = Math.floor((x + r) / c);
    const y1 = Math.floor((y + r) / c);
    for (let cy = Math.floor((y - r) / c); cy <= y1; cy++) {
      for (let cx = Math.floor((x - r) / c); cx <= x1; cx++) {
        const arr = this.cells.get(this.key(cx, cy));
        if (arr) for (let i = 0; i < arr.length; i++) out.push(arr[i]);
      }
    }
    return out;
  }

  private key(cx: number, cy: number) {
    return (cx + 32768) * 65536 + (cy + 32768);
  }
}
