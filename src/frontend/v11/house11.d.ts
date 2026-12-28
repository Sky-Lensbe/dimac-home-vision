/** [naam, uitleg, x, y, z, kijkrichting buiten (null = binnen), aanbevolen beeldhoek] */
export type Checkpoint = [string, string, number, number, number, number | null, number];
export const checks10: Checkpoint[];
export const exterior10: number;
export function mountHouse10(root: ShadowRoot, signal: AbortSignal, source: HTMLImageElement): void;
export function makeSite11(photo: HTMLImageElement): HTMLCanvasElement;
export function geometry11(mode: number): Float32Array[];
export function camera11(mode: number, deg: number): number[];
export function renderer11(model: HTMLCanvasElement, atlas: HTMLCanvasElement): { draw(mode: number, m: number[], moving?: boolean): void; release(): void };
export function cpu11(canvas: HTMLCanvasElement, atlas: HTMLCanvasElement, geometry: Float32Array[][]): { draw(mode: number, m: number[], moving?: boolean): void; release(): void };
export function interior11(tools: Record<string, Function>): void;
