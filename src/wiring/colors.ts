import type { WireColor } from '../types';

/** Same order as the colour list in the wire colour menu. */
export const WIRE_COLORS: WireColor[] = ['black', 'red', 'orange', 'yellow', 'green', 'turquoise', 'blue', 'purple', 'pink', 'brown', 'gray', 'white'];

export const WIRE_HEX: Record<WireColor, string> = {
  black: '#33363b',
  red: '#e5262b',
  orange: '#f57c12',
  yellow: '#f9d40f',
  green: '#2fb34a',
  turquoise: '#5ccfd9',
  blue: '#1f8fd6',
  purple: '#8a35a8',
  pink: '#e1309a',
  brown: '#a26a35',
  gray: '#9aa0a6',
  white: '#f7f8fa',
};

/** Darker outline so wires stay visible on light and dark canvases and crossings read as non-connected. */
export const WIRE_DARK: Record<WireColor, string> = {
  black: '#000000',
  red: '#8e1014',
  orange: '#93460a',
  yellow: '#987f00',
  green: '#12632a',
  turquoise: '#237f88',
  blue: '#0f4f80',
  purple: '#4d1b62',
  pink: '#801653',
  brown: '#55341a',
  gray: '#555a60',
  white: '#8a919b',
};
