// Astryx (https://github.com/meta/astryx) 기본 아이콘의 도형. Copyright (c) Meta Platforms, Inc. and affiliates. MIT License.
const P = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  check: '<path d="M5 13l4 4L19 7"/>',
  checkDouble: '<path d="M2 13l4 4L14 7"/><path d="M9 13l4 4L21 7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  chevronLeft: '<path d="M15 6l-6 6 6 6"/>',
  chevronRight: '<path d="M9 6l6 6-6 6"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  externalLink: '<path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/>',
  upload: '<path d="M12 16V4m0 0L7 9m5-5l5 5M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4"/>',
}
export const icon = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n].replace(/<(path|rect|circle)/g, '<$1 pathLength="1"')}</svg>`
// 두 상태를 겹쳐 두고 부모의 data-on 으로 바꾼다
export const swap = (off, on) => `<span class="swap">${icon(off, 'off')}${icon(on, 'on')}</span>`
