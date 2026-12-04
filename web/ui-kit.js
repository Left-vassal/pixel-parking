export const SVG_NS = 'http://www.w3.org/2000/svg';

export function domEl(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
}

export function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  return node;
}

const ICON_PATHS = {
  refresh: [
    'M13 4v4h-4',
    'M3 12V8h4',
    'M4.5 7.5A4.8 4.8 0 0 1 12.2 5.4',
    'M11.5 8.5A4.8 4.8 0 0 1 3.8 10.6'
  ],
  folder: [
    'M2 4.5h4.2l1.4 1.5H14v7.5H2z'
  ],
  shield: [
    'M8 2L13 4v4c0 3.2-2.1 5.4-5 6.2C5.1 13.4 3 11.2 3 8V4z',
    'M6 8.2l1.5 1.5L10.5 6.6'
  ],
  copy: [
    'M5 5h8v9H5z',
    'M3 11V3h8'
  ],
  sparkle: [
    'M8 2v12',
    'M2 8h12',
    'M4.2 4.2l7.6 7.6',
    'M11.8 4.2l-7.6 7.6'
  ],
  reset: [
    'M4 5.5A5 5 0 1 1 3.2 9.5',
    'M4 2.5v3.2h3.2'
  ],
  terminal: [
    'M2 3h12v10H2z',
    'M4.5 6.5l2 1.8-2 1.8',
    'M8 10h3.5'
  ],
  check: [
    'M3.5 8.5l3 3 6-6.5'
  ]
};

export function icon(name, { size = 14 } = {}) {
  const svg = svgEl('svg', {
    viewBox: '0 0 16 16',
    width: String(size),
    height: String(size),
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '1.6',
    'stroke-linecap': 'square',
    'stroke-linejoin': 'miter',
    'aria-hidden': 'true'
  });
  const paths = ICON_PATHS[name] || ICON_PATHS.sparkle;
  for (const d of paths) {
    svg.append(svgEl('path', { d }));
  }
  return svg;
}
