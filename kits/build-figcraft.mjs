#!/usr/bin/env node
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runFigcraft } from '../workflow/storyboard.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const FONT = 'Inter', SERIF = 'Playfair Display', MONO = 'Liberation Mono';

const txt = (name, text, { x = 0, y = 0, size = 14, weight = 400, fill = { $var: 'Label/Primary' }, width, align = 'left', family = FONT } = {}) => ({
  type: 'text', name, x, y, ...(width ? { width } : {}), text,
  props: { fontFamily: family, fontWeight: weight, fontSize: size, fill, textAlign: align, ...(width ? { textAutoResize: 'height' } : {}) },
});
const rect = (name, x, y, w, h, props = {}) => ({ type: 'rectangle', name, x, y, width: w, height: h, props });
const ellipse = (name, x, y, w, h, props = {}) => ({ type: 'ellipse', name, x, y, width: w, height: h, props });
const frame = (name, x, y, w, h, props = {}, children = []) => ({ type: 'frame', name, x, y, width: w, height: h, props, children });
const comp = (name, x, y, w, h, props = {}, children = []) => ({ type: 'component', name, x, y, width: w, height: h, props, children });

const pageHeader = (title, subtitle, w = 1320) => frame('Page Header', 48, 40, w, 76, { fill: 'none' }, [
  txt('Title', title, { size: 30, weight: 700, fill: '#F5F6FA' }),
  txt('Subtitle', subtitle, { y: 40, size: 14, fill: '#9AA3B2' }),
]);

const colorVars = pairs => [
  { command: 'variable.createCollection', params: { name: 'Colors', modes: ['Light', 'Dark'] } },
  ...pairs.map(([name, Light, Dark]) => ({ command: 'variable.create', params: { collection: 'Colors', name, type: 'color', values: { Light, Dark } } })),
];

const paletteBoard = (x, dark, swatches, lightBg = '#F3F2F7') => frame(dark ? 'Dark Palette' : 'Light Palette', x, 140, 640, 290, {
  cornerRadius: 20, fill: dark ? '#181A22' : lightBg, stroke: dark ? '#FFFFFF1A' : 'none', strokeWeight: dark ? 1 : 0, layout: 'vertical', gap: 14, padding: 24,
}, [
  txt('H', dark ? 'Dark Mode Tokens (Colors/Dark)' : 'Light Mode Tokens', { size: 16, weight: 700, fill: dark ? '#F5F6FA' : '#121116' }),
  frame('Grid', 0, 0, 592, 200, { fill: 'none', layout: 'horizontal', wrap: true, gap: 12 },
    swatches.map(([lbl, v]) => frame(`Sw/${dark ? 'D' : 'L'}/${lbl}`, 0, 0, 136, 86, {
      cornerRadius: 13, fill: dark ? '#222531' : '#FFFFFF', stroke: dark ? '#FFFFFF18' : '#00000014', strokeWeight: 1, padding: 10, layout: 'vertical', gap: 6,
    }, [rect('Chip', 0, 0, 116, 42, { cornerRadius: 8, fill: { $var: v } }), txt('N', lbl, { size: 12, weight: 600, fill: dark ? '#F5F6FA' : '#121116' })]))),
]);

const glassShowcase = (stops, cards, subtitle) => frame('Liquid Glass Strip', 48, 464, 1312, 300, {
  cornerRadius: 24, fills: [{ type: 'linearGradient', stops, from: [0, 0], to: [1, 1] }],
  layout: 'horizontal', gap: 24, mainAlign: 'center', crossAlign: 'center', padding: 32,
}, cards.map(([lbl, bg, rim, fg]) => comp(`Material/${lbl}`, 0, 0, 290, 200, {
  cornerRadius: 26, cornerSmoothing: 0.6, fill: bg, stroke: rim, strokeWeight: 1,
  layout: 'vertical', mainAlign: 'spaceBetween', padding: 22,
  effects: [{ type: 'backgroundBlur', radius: 30 }, { type: 'dropShadow', color: '#0000003A', offset: [0, 14], radius: 32, spread: 0 }],
}, [txt('T', lbl, { size: 16, weight: 700, fill: fg }), txt('D', subtitle, { size: 12.5, fill: fg })])));

// ── iOS 27 Kit ────────────────────────────────────────────────────────────────
function iosCommands() {
  const statusBar = (name, darkText = true) => {
    const fg = darkText ? '#121116' : '#FFFFFF';
    return comp(name, 0, 0, 393, 54, { fill: 'none' }, [
      txt('Time', '9:41', { x: 30, y: 18, size: 16, weight: 700, fill: fg }),
      frame('DynamicIsland', 135, 11, 123, 36, { cornerRadius: 18, fill: '#000000' }, [ellipse('Lens', 99, 12.5, 11, 11, { fill: '#1C2A48', stroke: '#3D5A9966', strokeWeight: 1 })]),
      ...[5, 7, 10, 13].map((h, i) => rect(`Sig${i}`, 302 + i * 5, 32 - h, 3, h, { cornerRadius: 1, fill: fg })),
      ellipse('Wifi', 329, 24, 6, 6, { fill: fg }),
      frame('Battery', 343, 20, 24, 12, { cornerRadius: 3.5, fill: 'none', stroke: fg, strokeWeight: 1.2 }, [rect('Charge', 2, 2, 18, 8, { cornerRadius: 1.8, fill: fg })]),
      rect('Cap', 368, 24, 2, 4, { cornerRadius: 1, fill: fg }),
    ]);
  };
  const homeBar = (name, light = false) => comp(name, 0, 0, 393, 26, { fill: 'none' }, [rect('Pill', 127, 13, 139, 5, { cornerRadius: 2.5, fill: light ? '#FFFFFFDD' : '#121116DD' })]);
  const notif = (name, x, y, { title = 'Friday Friends', msg = 'Sam: Grab a dish for Friday — no sign-up!', badgeBg = '#24C844', badgeGlyph = 'M', dark = false } = {}) => comp(name, x, y, 369, 76, {
    cornerRadius: 26, cornerSmoothing: 0.6, fill: dark ? '#201C2CD9' : '#FFFFFFDF', stroke: dark ? '#FFFFFF30' : '#FFFFFFEE', strokeWeight: 1,
    layout: 'horizontal', gap: 12, crossAlign: 'center', padding: [12, 15, 12, 14],
    effects: [{ type: 'backgroundBlur', radius: 32 }, { type: 'dropShadow', color: '#00000033', offset: [0, 14], radius: 32, spread: 0 }],
  }, [
    frame('Icon', 0, 0, 42, 42, { cornerRadius: 11, cornerSmoothing: 0.6, fill: badgeBg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('G', badgeGlyph, { size: 18, weight: 700, fill: '#FFFFFF' })]),
    frame('Body', 0, 0, 286, 46, { fill: 'none', layout: 'vertical', gap: 3 }, [
      frame('Top', 0, 0, 286, 18, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [
        txt('Title', title, { size: 14, weight: 700, fill: dark ? '#FFFFFF' : '#121116' }),
        txt('Time', 'now', { size: 12, fill: dark ? '#FFFFFF99' : '#12111688' }),
      ]),
      txt('Msg', msg, { width: 286, size: 13, fill: dark ? '#FFFFFFDE' : '#121116CC' }),
    ]),
  ]);
  const iosAlert = (name, x, y, { title = 'Dip Is Already Covered', msg = 'Priya is bringing hummus. Pick Dessert or Drinks instead?', cancel = 'Cancel', confirm = 'Pick Dessert', stacked = false } = {}) => comp(name, x, y, 296, stacked ? 242 : 178, {
    cornerRadius: 30, cornerSmoothing: 0.6, fill: '#FFFFFFEC', stroke: '#FFFFFFF5', strokeWeight: 1,
    layout: 'vertical', gap: 14, crossAlign: 'center', padding: [22, 20, 18, 20],
    effects: [{ type: 'backgroundBlur', radius: 34 }, { type: 'dropShadow', color: '#00000040', offset: [0, 18], radius: 42, spread: 0 }],
  }, [
    frame('Text', 0, 0, 256, 70, { fill: 'none', layout: 'vertical', gap: 6, crossAlign: 'center' }, [
      txt('T', title, { width: 256, size: 17, weight: 700, fill: '#121116', align: 'center' }),
      txt('M', msg, { width: 256, size: 13.5, fill: '#121116A6', align: 'center' }),
    ]),
    stacked
      ? frame('Btns', 0, 0, 256, 108, { fill: 'none', layout: 'vertical', gap: 8 }, [
          frame('B1', 0, 0, 256, 42, { cornerRadius: 21, fill: '#007AFF', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', confirm, { size: 15, weight: 600, fill: '#FFFFFF' })]),
          frame('B2', 0, 0, 256, 42, { cornerRadius: 21, fill: '#FF3B301F', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', cancel, { size: 15, weight: 600, fill: '#D72B22' })]),
        ])
      : frame('Btns', 0, 0, 256, 44, { fill: 'none', layout: 'horizontal', gap: 10 }, [
          frame('B1', 0, 0, 123, 44, { cornerRadius: 22, fill: '#12111614', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', cancel, { size: 15, weight: 600, fill: '#121116' })]),
          frame('B2', 0, 0, 123, 44, { cornerRadius: 22, fill: '#007AFF', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', confirm, { size: 15, weight: 600, fill: '#FFFFFF' })]),
        ]),
  ]);
  const keyCap = (ch, w = 33, bg = '#FFFFFFF2', fg = '#121116', size = 18, weight = 400) => frame(`K-${ch}`, 0, 0, w, 42, {
    cornerRadius: 7, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center',
    effects: [{ type: 'dropShadow', color: '#00000038', offset: [0, 1], radius: 1, spread: 0 }],
  }, [txt('L', ch, { size, weight, fill: fg })]);

  const swatches = [['Blue', 'Fill/Blue'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Amber', 'Fill/Amber'], ['Plum', 'Fill/Plum'], ['Canvas', 'Surface/Canvas'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary']];
  const safariBtn = (name, child) => frame(name, 0, 0, 40, 40, { cornerRadius: 20, fill: '#FFFFFFCC', stroke: '#FFFFFFEE', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', effects: [{ type: 'dropShadow', color: '#0000001F', offset: [0, 6], radius: 16, spread: 0 }] }, [child]);

  return [
    ...colorVars([
      ['Label/Primary', '#121116', '#F5F6FA'], ['Label/Secondary', '#1211169E', '#F5F6FA9E'], ['Label/Tertiary', '#12111652', '#F5F6FA52'],
      ['Surface/Canvas', '#F3F2F7', '#0E0F14'], ['Surface/Card', '#FFFFFF', '#1C1E26'], ['Surface/Glass', '#FFFFFFC4', '#1E1D28C4'],
      ['Fill/Blue', '#007AFF', '#0A84FF'], ['Fill/Green', '#24A148', '#30D158'], ['Fill/Red', '#E53935', '#FF453A'],
      ['Fill/Amber', '#C97614', '#FFB340'], ['Fill/Plum', '#5C2A58', '#9D5798'], ['Stroke/Separator', '#1211161A', '#FFFFFF22'],
    ]),
    { command: 'page.rename', params: { name: 'Colors & Materials' } },
    { command: 'page.setBackground', params: { color: '#0E1016' } },
    { command: 'node.create', params: { type: 'section', name: 'iOS 27 — Colors & Liquid Glass', x: 0, y: 0, width: 1420, height: 820, props: { fill: '#0E1016' }, children: [
      pageHeader('iOS 27 — Colors & Liquid Glass Materials', 'Clean-room native FigCraft iOS UI kit with Light & Dark variable modes.'),
      paletteBoard(48, false, swatches), paletteBoard(720, true, swatches),
      glassShowcase(['#27192D', '#6B344D', '#D98A4E'], [['Clear Glass', '#FFFFFF34', '#FFFFFF66', '#FFFFFF'], ['Regular Light', '#FFFFFFB8', '#FFFFFFEE', '#121116'], ['Regular Dark', '#1B1824B0', '#FFFFFF36', '#FFFFFF'], ['Elevated Sheet', '#F6F5FAE8', '#FFFFFFF5', '#121116']], 'iOS 27 Liquid Glass surface'),
    ] } },

    { command: 'page.add', params: { name: 'System Chrome & Bars' } },
    { command: 'page.setBackground', params: { color: '#0E1016' } },
    { command: 'node.create', params: { type: 'section', name: 'System Chrome & Bars', x: 0, y: 0, width: 1360, height: 760, props: { fill: '#0E1016' }, children: [
      pageHeader('System Chrome, Dynamic Island & Bars', 'Reusable Status Bars, Live Activity, Floating Safari Bar, Toast, and Home Indicators.'),
      frame('LightChrome', 48, 140, 440, 560, { cornerRadius: 24, fill: '#F3F2F7', layout: 'vertical', gap: 24, crossAlign: 'center', padding: 22 }, [
        txt('L', 'On Light Surface', { size: 14, weight: 700, fill: '#121116' }),
        statusBar('StatusBar/Light', true),
        comp('SafariBar/Floating', 0, 0, 365, 42, { fill: 'none', layout: 'horizontal', gap: 8, crossAlign: 'center' }, [
          safariBtn('Back', txt('L', '‹', { size: 22, weight: 500, fill: '#121116' })),
          frame('URL', 0, 0, 221, 40, { cornerRadius: 20, fill: '#FFFFFFCC', stroke: '#FFFFFFEE', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('D', 'potluck.app/friday-sams', { size: 13.5, weight: 500, fill: '#121116' })]),
          safariBtn('Share', txt('S', '↑', { size: 17, weight: 600, fill: '#121116' })),
          safariBtn('Tabs', rect('B', 0, 0, 14, 14, { cornerRadius: 3, fill: 'none', stroke: '#121116', strokeWeight: 1.6 })),
        ]),
        homeBar('HomeIndicator/Dark', false),
      ]),
      frame('DarkChrome', 520, 140, 440, 560, { cornerRadius: 24, fills: [{ type: 'linearGradient', stops: ['#1C1829', '#2E2034', '#4B2E3F'], from: [0, 0], to: [1, 1] }], layout: 'vertical', gap: 24, crossAlign: 'center', padding: 22 }, [
        txt('L', 'On Dark / Hero Surface', { size: 14, weight: 700, fill: '#FFFFFF' }),
        statusBar('StatusBar/Dark', false),
        comp('DynamicIsland/LiveActivity', 0, 0, 361, 74, { cornerRadius: 34, cornerSmoothing: 0.6, fill: '#08090C', stroke: '#FFFFFF24', strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 18, 12, 16] }, [
          frame('Left', 0, 0, 236, 42, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center' }, [
            frame('Badge', 0, 0, 38, 38, { cornerRadius: 11, fills: [{ type: 'linearGradient', stops: ['#7A3A75', '#481D45'], from: [0, 0], to: [1, 1] }], layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('P', 'P', { size: 17, weight: 700, fill: '#FFFFFF' })]),
            frame('Meta', 0, 0, 182, 36, { fill: 'none', layout: 'vertical', gap: 2 }, [txt('T', 'Friday at Sam’s', { size: 13.5, weight: 700, fill: '#FFFFFF' }), txt('S', '4 of 6 dishes claimed', { size: 12, fill: '#FFFFFFAA' })]),
          ]),
          txt('Stat', '2 left', { size: 13.5, weight: 700, fill: '#4ADE80' }),
        ]),
        comp('Toast/DarkGlass', 0, 0, 361, 48, { cornerRadius: 24, cornerSmoothing: 0.6, fill: '#1C1B24E6', stroke: '#FFFFFF2E', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', padding: [0, 16, 0, 16] }, [txt('T', '✓  You’re bringing Brownies — no 3rd hummus.', { size: 13.5, weight: 600, fill: '#FFFFFF' })]),
        homeBar('HomeIndicator/Light', true),
      ]),
    ] } },

    { command: 'page.add', params: { name: 'Notifications, Alerts & Sheets' } },
    { command: 'page.setBackground', params: { color: '#0E1016' } },
    { command: 'node.create', params: { type: 'section', name: 'Notifications, Alerts & Sheets', x: 0, y: 0, width: 1420, height: 860, props: { fill: '#0E1016' }, children: [
      pageHeader('Notifications, Alerts & Share Sheet', 'Native iOS 27 Liquid Glass overlays — 100% editable.'),
      frame('OverlayCanvas', 48, 140, 1320, 660, { cornerRadius: 26, fills: [{ type: 'linearGradient', stops: ['#241C32', '#352640', '#5E3B4A'], from: [0, 0], to: [1, 1] }] }, [
        notif('Notification/Light', 36, 36, { dark: false }),
        notif('Notification/Dark', 36, 132, { title: 'Potluck · Live update', msg: 'Mia claimed Focaccia — 2 dishes still needed.', badgeBg: '#5C2A58', badgeGlyph: 'P', dark: true }),
        iosAlert('Alert/SideBySide', 36, 240, { stacked: false }),
        iosAlert('Alert/Stacked', 360, 240, { title: 'Remove Dish?', msg: 'Other guests will see this slot reopen.', cancel: 'Remove', confirm: 'Keep Dish', stacked: true }),
        comp('ShareSheet/LiquidGlass', 892, 168, 377, 456, { cornerRadius: 36, cornerSmoothing: 0.6, fill: '#F6F5FAE8', stroke: '#FFFFFFF5', strokeWeight: 1, layout: 'vertical', gap: 15, padding: [10, 16, 22, 16], effects: [{ type: 'backgroundBlur', radius: 36 }, { type: 'dropShadow', color: '#00000044', offset: [0, 18], radius: 44, spread: 0 }] }, [
          frame('GW', 0, 0, 345, 6, { fill: 'none', layout: 'horizontal', mainAlign: 'center' }, [rect('G', 0, 0, 38, 5, { cornerRadius: 2.5, fill: '#1C1A2438' })]),
          frame('Hdr', 0, 0, 345, 58, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center', stroke: '#1C1A241A', strokeBottomWeight: 1, strokeSides: [false, false, true, false], padding: [0, 0, 10, 0] }, [
            frame('Cov', 0, 0, 48, 48, { cornerRadius: 13, fills: [{ type: 'linearGradient', stops: ['#3A1F3E', '#B56B45'], from: [0, 0], to: [1, 1] }], layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('P', 'P', { size: 20, weight: 700, fill: '#FFFFFF' })]),
            frame('M', 0, 0, 240, 38, { fill: 'none', layout: 'vertical', gap: 2 }, [txt('T', 'Friday at Sam’s', { size: 15.5, weight: 700, fill: '#121116' }), txt('S', 'potluck.app/friday-sams · No sign-up', { size: 12.5, fill: '#12111699' })]),
            frame('X', 0, 0, 30, 30, { cornerRadius: 15, fill: '#1C1A241A', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('X', '×', { size: 18, weight: 600, fill: '#12111699' })]),
          ]),
          frame('Contacts', 0, 0, 345, 92, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', stroke: '#1C1A241A', strokeBottomWeight: 1, strokeSides: [false, false, true, false], padding: [0, 2, 10, 2] },
            [['FF', 'Friday\nFriends', '#2563EB'], ['P', 'Priya', '#C2410C'], ['M', 'Mia', '#15803D'], ['A', 'Alex', '#7C3AED'], ['T', 'Tom', '#0F766E']].map(([i, l, bg]) => frame(`C-${i}`, 0, 0, 62, 82, { fill: 'none', layout: 'vertical', gap: 6, crossAlign: 'center' }, [frame('O', 0, 0, 52, 52, { cornerRadius: 26, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('I', i, { size: 17, weight: 700, fill: '#FFFFFF' })]), txt('N', l, { width: 62, size: 10.5, weight: 500, fill: '#121116', align: 'center' })]))),
          frame('Apps', 0, 0, 345, 86, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceAround', stroke: '#1C1A241A', strokeBottomWeight: 1, strokeSides: [false, false, true, false], padding: [0, 4, 10, 4] },
            [['AirDrop', '#007AFF', '◎'], ['Messages', '#24C844', '●'], ['Mail', '#0EA5E9', '✉'], ['Notes', '#F5B82E', '≡']].map(([l, bg, s]) => frame(`A-${l}`, 0, 0, 66, 76, { fill: 'none', layout: 'vertical', gap: 6, crossAlign: 'center' }, [frame('Sq', 0, 0, 54, 54, { cornerRadius: 14, cornerSmoothing: 0.6, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('S', s, { size: 22, weight: 700, fill: '#FFFFFF' })]), txt('N', l, { size: 11, weight: 500, fill: '#121116', align: 'center' })]))),
          frame('Acts', 0, 0, 345, 98, { cornerRadius: 18, fill: '#FFFFFF', clip: true, layout: 'vertical' }, [
            frame('Copy', 0, 0, 345, 49, { fill: '#007AFF14', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 16, 0, 16], stroke: '#1C1A2418', strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [txt('L', 'Copy Link', { size: 15, weight: 600, fill: '#007AFF' }), txt('C', '✓', { size: 16, weight: 700, fill: '#007AFF' })]),
            frame('Add', 0, 0, 345, 49, { fill: '#FFFFFF', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 16, 0, 16] }, [txt('L', 'Add to Home Screen', { size: 15, weight: 500, fill: '#121116' }), txt('P', '+', { size: 18, fill: '#12111688' })]),
          ]),
        ]),
      ]),
    ] } },

    { command: 'page.add', params: { name: 'Keyboard & Controls' } },
    { command: 'page.setBackground', params: { color: '#0E1016' } },
    { command: 'node.create', params: { type: 'section', name: 'Keyboard & Controls', x: 0, y: 0, width: 1360, height: 680, props: { fill: '#0E1016' }, children: [
      pageHeader('System Keyboard & Controls', 'iPhone 393px Liquid Glass QWERTY keyboard, buttons, chips, and text fields.'),
      comp('Keyboard/iPhoneLight', 48, 150, 393, 294, { fill: '#D4D6DFE6', stroke: '#FFFFFFB0', strokeTopWeight: 1, strokeSides: [true, false, false, false], layout: 'vertical', gap: 9, padding: [8, 6, 26, 6] }, [
        frame('Sug', 0, 0, 381, 28, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceAround', crossAlign: 'center' }, ['“Priya”', 'Hummus', 'Dip'].map((s, i) => txt(`S${i}`, s, { size: 14, weight: i ? 400 : 500, fill: '#121116' }))),
        frame('R1', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 5, mainAlign: 'center' }, 'QWERTYUIOP'.split('').map(c => keyCap(c))),
        frame('R2', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 5, mainAlign: 'center' }, 'ASDFGHJKL'.split('').map(c => keyCap(c))),
        frame('R3', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 5, mainAlign: 'center' }, [keyCap('⇧', 44, '#AEB3C0', '#121116', 16, 600), ...'ZXCVBNM'.split('').map(c => keyCap(c)), keyCap('⌫', 44, '#AEB3C0', '#121116', 15, 600)]),
        frame('R4', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 6, mainAlign: 'center' }, [keyCap('123', 48, '#AEB3C0', '#121116', 14, 600), keyCap('space', 228, '#FFFFFFF2', '#121116', 14, 400), keyCap('Claim', 88, '#007AFF', '#FFFFFF', 15, 600)]),
      ]),
      frame('ControlsBoard', 484, 150, 560, 440, { cornerRadius: 22, fill: '#F3F2F7', layout: 'vertical', gap: 18, padding: 26 }, [
        txt('H1', 'Primary CTA, Text Field & Chips', { size: 15, weight: 700, fill: '#121116' }),
        comp('Button/PrimaryCTA', 0, 0, 340, 50, { cornerRadius: 25, cornerSmoothing: 0.6, fills: [{ type: 'linearGradient', stops: ['#6F346B', '#4C1F48'], from: [0, 0], to: [0, 1] }], layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', '↑  Share Invite Link', { size: 16, weight: 600, fill: '#FFFFFF' })]),
        comp('TextField/ValueEntered', 0, 0, 340, 48, { cornerRadius: 14, fill: '#FFFFFF', stroke: '#007AFF', strokeWeight: 1.5, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 14, 0, 14] }, [txt('V', 'Priya|', { size: 16, weight: 500, fill: '#121116' }), txt('R', 'Guest', { size: 13, fill: '#12111688' })]),
        frame('Pills', 0, 0, 340, 34, { fill: 'none', layout: 'horizontal', gap: 10, crossAlign: 'center' }, [
          ['Open', 68, '#FFF4E2', '#A85B06'], ['Claim', 74, '#5C2A58', '#FFFFFF'], ['✓ Claimed', 92, '#E7F6EC', '#1E7A38'], ['Taken', 72, '#FFE5E3', '#C62828'],
        ].map(([l, w, bg, fg]) => comp(`Chip/${l.replace(/[^A-Za-z]/g, '')}`, 0, 0, w, 28, { cornerRadius: 14, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', l, { size: 13, weight: 600, fill: fg })]))),
      ]),
    ] } },

    { command: 'page.add', params: { name: 'System Screens' } },
    { command: 'page.setBackground', params: { color: '#0E1016' } },
    { command: 'node.create', params: { type: 'section', name: 'Full System Screens (393×852)', x: 0, y: 0, width: 1000, height: 1060, props: { fill: '#0E1016' }, children: [
      pageHeader('System Screens (393×852)', 'Lock Screen and iMessage Group Chat — built natively in FigCraft.', 900),
      comp('Screen/LockScreen', 48, 140, 393, 852, { cornerRadius: 53, cornerSmoothing: 0.6, clip: true, fills: [{ type: 'linearGradient', stops: ['#171A2E', '#2A1D38', '#4F3546', '#181E2B'], from: [0, 0], to: [0.8, 1] }], stroke: '#5C5A64', strokeWeight: 2 }, [
        statusBar('LS/Status', false),
        txt('Date', 'Friday, December 4', { x: 0, y: 84, width: 393, size: 19, weight: 500, fill: '#FFFFFFE8', align: 'center' }),
        txt('Clock', '9:41', { x: 0, y: 112, width: 393, size: 88, weight: 700, fill: '#FFFFFF', align: 'center' }),
        notif('LS/N1', 12, 566, { title: 'Friday Friends', msg: 'Sam: Grab a dish for Friday — no sign-up!', badgeBg: '#24C844', badgeGlyph: 'M', dark: true }),
        notif('LS/N2', 12, 654, { title: 'Potluck', msg: 'Mia claimed Focaccia — 2 dishes open.', badgeBg: '#5C2A58', badgeGlyph: 'P', dark: true }),
        frame('Flash', 40, 760, 48, 48, { cornerRadius: 24, fill: '#1C1A2688', stroke: '#FFFFFF33', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('F', '☀', { size: 18, fill: '#FFFFFF' })]),
        frame('Cam', 305, 760, 48, 48, { cornerRadius: 24, fill: '#1C1A2688', stroke: '#FFFFFF33', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('C', '◎', { size: 18, fill: '#FFFFFF' })]),
        homeBar('LS/Home', true),
      ]),
      comp('Screen/iMessage', 486, 140, 393, 852, { cornerRadius: 53, cornerSmoothing: 0.6, clip: true, fill: '#F8F9FC', stroke: '#5C5A64', strokeWeight: 2 }, [
        statusBar('IM/Status', true),
        notif('IM/Banner', 12, 58, { dark: false }),
        frame('Nav', 14, 148, 365, 36, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [
          frame('Back', 0, 0, 58, 34, { cornerRadius: 17, fill: '#FFFFFFD8', stroke: '#00000012', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('B', '‹ 12', { size: 14, weight: 600, fill: '#007AFF' })]),
          frame('Grp', 0, 0, 152, 34, { cornerRadius: 17, fill: '#FFFFFFD8', stroke: '#00000012', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('G', 'Friday Friends', { size: 13.5, weight: 600, fill: '#121116' })]),
          frame('FT', 0, 0, 36, 36, { cornerRadius: 18, fill: '#FFFFFFD8', stroke: '#00000012', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('V', '▶', { size: 13, weight: 600, fill: '#007AFF' })]),
        ]),
        txt('Stamp', 'Today 6:14 PM', { x: 0, y: 204, width: 393, size: 11.5, weight: 500, fill: '#1211167A', align: 'center' }),
        txt('S1', 'Alex', { x: 24, y: 230, size: 11.5, weight: 500, fill: '#1211167A' }),
        frame('B1', 16, 248, 250, 42, { cornerRadius: 18, fill: '#E9E9EE', layout: 'horizontal', crossAlign: 'center', padding: [0, 14, 0, 14] }, [txt('T', 'Should I bring hummus again?', { size: 15, fill: '#121116' })]),
        txt('S2', 'Priya', { x: 24, y: 304, size: 11.5, weight: 500, fill: '#1211167A' }),
        frame('B2', 16, 322, 274, 58, { cornerRadius: 18, fill: '#E9E9EE', layout: 'horizontal', crossAlign: 'center', padding: [8, 14, 8, 14] }, [txt('T', 'Wait, I literally have hummus in my basket right now', { width: 246, size: 15, fill: '#121116' })]),
        frame('B3', 98, 396, 279, 58, { cornerRadius: 18, fills: [{ type: 'linearGradient', stops: ['#1E90FF', '#007AFF'], from: [0, 0], to: [0, 1] }], layout: 'horizontal', crossAlign: 'center', padding: [8, 14, 8, 14] }, [txt('T', 'Not this time — claim a dish here, no app or login needed.', { width: 251, size: 15, fill: '#FFFFFF' })]),
        frame('OG', 102, 468, 275, 164, { cornerRadius: 22, cornerSmoothing: 0.6, fill: '#FFFFFF', stroke: '#00000014', strokeWeight: 1, clip: true, layout: 'vertical' }, [
          frame('Art', 0, 0, 275, 108, { fills: [{ type: 'linearGradient', stops: ['#27192D', '#5B2D45', '#C27447'], from: [0, 0], to: [1, 1] }], layout: 'vertical', mainAlign: 'spaceBetween', padding: [14, 16, 14, 16] }, [
            txt('D', 'Fri, Dec 4 · 7:00 PM', { size: 11, weight: 600, fill: '#FFFFFFCC' }),
            frame('H', 0, 0, 243, 48, { fill: 'none', layout: 'vertical', gap: 2 }, [txt('T', 'Friday at Sam’s', { family: SERIF, size: 21, weight: 700, fill: '#FFFFFF' }), txt('S', '6 dishes open · Tap to claim', { size: 12.5, fill: '#FFFFFFCC' })]),
          ]),
          frame('Foot', 0, 0, 275, 56, { fill: '#FFFFFF', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 14, 0, 14] }, [
            frame('D', 0, 0, 160, 34, { fill: 'none', layout: 'vertical', gap: 1 }, [txt('P', 'Potluck', { size: 13.5, weight: 700, fill: '#121116' }), txt('U', 'potluck.app', { size: 12, fill: '#12111688' })]),
            frame('Btn', 0, 0, 62, 28, { cornerRadius: 14, fill: '#5C2A58', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('O', 'Open', { size: 12.5, weight: 600, fill: '#FFFFFF' })]),
          ]),
        ]),
        txt('Deliv', 'Delivered', { x: 316, y: 638, size: 11, weight: 500, fill: '#12111680' }),
        frame('Comp', 14, 782, 365, 38, { fill: 'none', layout: 'horizontal', gap: 8, crossAlign: 'center' }, [
          frame('Plus', 0, 0, 36, 36, { cornerRadius: 18, fill: '#FFFFFF', stroke: '#00000018', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('P', '+', { size: 20, fill: '#12111688' })]),
          frame('In', 0, 0, 321, 38, { cornerRadius: 19, fill: '#FFFFFF', stroke: '#00000018', strokeWeight: 1, layout: 'horizontal', crossAlign: 'center', padding: [0, 14, 0, 14] }, [txt('I', 'iMessage', { size: 15, fill: '#1211164A' })]),
        ]),
        homeBar('IM/Home', false),
      ]),
    ] } },
  ];
}

// ── macOS 27 Kit ──────────────────────────────────────────────────────────────
function macosCommands() {
  const lights = () => ['#FF5F57', '#FEBC2E', '#28C840'].map((c, i) => ellipse(`l-${i}`, 14 + i * 20, 13, 12, 12, { fill: c, stroke: '#00000024', strokeWeight: 0.5 }));
  const btn = (name, { style = 'Primary', state = 'Default', label = style, w = 104 } = {}) => comp(name, 0, 0, w, 28, {
    cornerRadius: 7, cornerSmoothing: 0.6,
    fill: style === 'Primary' ? { $var: 'Fill/Accent' } : style === 'Destructive' ? { $var: 'Fill/Red' } : { $var: 'Surface/Control' },
    stroke: style === 'Secondary' ? { $var: 'Stroke/Separator' } : 'none', strokeWeight: style === 'Secondary' ? 1 : 0,
    opacity: state === 'Disabled' ? 0.42 : 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', padding: [4, 14, 4, 14],
  }, [txt('Label', label, { size: 13, weight: style === 'Primary' ? 600 : 500, fill: style === 'Secondary' ? { $var: 'Label/Primary' } : '#FFFFFF' })]);
  const sw = (name, state = 'Off') => comp(name, 0, 0, 38, 22, { cornerRadius: 11, fill: state === 'On' ? { $var: 'Fill/Accent' } : state === 'Green' ? { $var: 'Fill/Green' } : '#8E8E9348' }, [ellipse('K', state === 'Off' ? 2 : 18, 2, 18, 18, { fill: '#FFFFFF' })]);
  const chk = (name, state = 'Off') => comp(name, 0, 0, 18, 18, { cornerRadius: 5, fill: state !== 'Off' ? { $var: 'Fill/Accent' } : { $var: 'Surface/Control' }, stroke: state !== 'Off' ? 'none' : { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, state !== 'Off' ? [txt('M', state === 'Mixed' ? '−' : '✓', { size: 12, weight: 700, fill: '#FFFFFF' })] : []);
  const rad = (name, on = false) => comp(name, 0, 0, 18, 18, { cornerRadius: 9, fill: on ? { $var: 'Fill/Accent' } : { $var: 'Surface/Control' }, stroke: on ? 'none' : { $var: 'Stroke/Separator' }, strokeWeight: 1 }, on ? [ellipse('D', 5.5, 5.5, 7, 7, { fill: '#FFFFFF' })] : []);
  const seg = (name, labels, active = 0) => comp(name, 0, 0, labels.length * 68 + 6, 28, { cornerRadius: 8, fill: '#16171C18', layout: 'horizontal', gap: 2, padding: 3, crossAlign: 'center' },
    labels.map((l, i) => frame(`s-${i}`, 0, 0, 68, 22, { cornerRadius: 6, fill: i === active ? { $var: 'Surface/Control' } : 'none', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', l, { size: 12, weight: i === active ? 600 : 500, fill: i === active ? { $var: 'Label/Primary' } : { $var: 'Label/Secondary' } })])));

  const controlsBoard = (x, dark) => {
    const p = dark ? 'D' : '', fg = dark ? '#F5F6FA' : '#16171C';
    return frame(dark ? 'Dark Controls' : 'Light Controls', x, 140, 610, 560, { cornerRadius: 20, fill: dark ? '#1E2028' : '#F1F2F7', stroke: dark ? '#FFFFFF1A' : 'none', strokeWeight: dark ? 1 : 0, layout: 'vertical', gap: 24, padding: 28 }, [
      txt('H1', `Push Buttons — ${dark ? 'Dark' : 'Light'}`, { size: 15, weight: 700, fill: fg }),
      frame('R1', 0, 0, 554, 34, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center' }, [btn(`Button${p}/Primary`), btn(`Button${p}/Secondary`, { style: 'Secondary' }), btn(`Button${p}/Destructive`, { style: 'Destructive', label: 'Delete' }), btn(`Button${p}/Disabled`, { state: 'Disabled', label: 'Disabled' })]),
      txt('H2', 'Toggle Switches', { size: 15, weight: 700, fill: fg }),
      frame('R2', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [sw(`Switch${p}/Off`, 'Off'), sw(`Switch${p}/Accent`, 'On'), sw(`Switch${p}/Green`, 'Green')]),
      txt('H3', 'Checkboxes & Radio Buttons', { size: 15, weight: 700, fill: fg }),
      frame('R3', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [chk(`Checkbox${p}/Off`, 'Off'), chk(`Checkbox${p}/On`, 'On'), chk(`Checkbox${p}/Mixed`, 'Mixed'), rad(`Radio${p}/Off`, false), rad(`Radio${p}/On`, true)]),
      txt('H4', 'Segmented Controls', { size: 15, weight: 700, fill: fg }),
      seg(`Segmented${p}/2`, ['Settings', 'Statistics'], dark ? 1 : 0),
      seg(`Segmented${p}/5`, ['Min', 'Less', 'Default', 'More', 'Max'], dark ? 3 : 2),
    ]);
  };
  const inputsBoard = (x, dark) => {
    const p = dark ? 'D' : '', fg = dark ? '#F5F6FA' : '#16171C';
    return frame(dark ? 'Inputs Dark' : 'Inputs Light', x, 140, 610, 440, { cornerRadius: 20, fill: dark ? '#1E2028' : '#F1F2F7', stroke: dark ? '#FFFFFF1A' : 'none', strokeWeight: dark ? 1 : 0, layout: 'vertical', gap: 18, padding: 28 }, [
      txt('L1', `${dark ? 'Dark' : 'Light'} Inputs, Pop-up & Sliders`, { size: 14, weight: 700, fill: fg }),
      comp(`TextField${p}/Default`, 0, 0, 320, 32, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('Ph', 'Enter value…', { size: 13, fill: { $var: 'Label/Tertiary' } })]),
      comp(`SearchField${p}/Focused`, 0, 0, 320, 32, { cornerRadius: 9, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Fill/Accent' }, strokeWeight: 2, layout: 'horizontal', gap: 8, crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('I', '⌕', { size: 15, fill: { $var: 'Label/Secondary' } }), txt('Q', dark ? 'Automatic Cues|' : 'Vehicle Motion Cues|', { size: 13 })]),
      comp(`PopupButton${p}/Default`, 0, 0, 220, 28, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('V', 'Gray dots', { size: 13, weight: 500 }), txt('C', '⌄', { size: 13, weight: 700, fill: { $var: 'Fill/Accent' } })]),
      comp(`Slider${p}/Continuous`, 0, 0, 320, 22, { fill: 'none' }, [rect('T', 0, 9, 320, 4, { cornerRadius: 2, fill: dark ? '#FFFFFF28' : '#16171C22' }), rect('F', 0, 9, 210, 4, { cornerRadius: 2, fill: { $var: 'Fill/Accent' } }), ellipse('K', 200, 1, 20, 20, { fill: '#FFFFFF', stroke: '#00000022', strokeWeight: 1 })]),
      comp(`ProgressBar${p}`, 0, 0, 320, 6, { cornerRadius: 3, fill: dark ? '#FFFFFF22' : '#16171C1C', clip: true }, [rect('F', 0, 0, dark ? 256 : 208, 6, { cornerRadius: 3, fill: { $var: dark ? 'Fill/Green' : 'Fill/Accent' } })]),
    ]);
  };
  const menuBar = (name, x, y, dark = true) => comp(name, x, y, 1280, 28, {
    fill: dark ? '#181A2299' : '#FFFFFFAA', stroke: dark ? '#FFFFFF22' : '#00000014', strokeBottomWeight: 1, strokeSides: [false, false, true, false],
    layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 16, 0, 16],
  }, [
    frame('L', 0, 0, 420, 22, { fill: 'none', layout: 'horizontal', gap: 16, crossAlign: 'center' }, [txt('A', '', { size: 14, weight: 700, fill: dark ? '#FFFFFF' : '#16171C' }), txt('App', 'Finder', { size: 13, weight: 700, fill: dark ? '#FFFFFF' : '#16171C' }), ...['File', 'Edit', 'View', 'Go', 'Window', 'Help'].map(m => txt(m, m, { size: 13, weight: 500, fill: dark ? '#FFFFFF' : '#16171C' }))]),
    txt('R', 'Wi-Fi    Fri Dec 4  9:41 AM', { size: 12.5, weight: 500, fill: dark ? '#FFFFFF' : '#16171C' }),
  ]);
  const dropdown = (x, dark) => comp(`MenuDropdown/${dark ? 'Dark' : 'Light'}`, x, 246, 286, 226, {
    cornerRadius: 13, fill: dark ? '#232632E8' : '#FFFFFFE8', stroke: dark ? '#FFFFFF28' : '#FFFFFFF0', strokeWeight: 1,
    layout: 'vertical', gap: 2, padding: 6, effects: [{ type: 'dropShadow', color: '#00000045', offset: [0, 14], radius: 32, spread: 0 }],
  }, [['', 'Show Cues', '⌘⇧M', false, false], ['✓', 'Automatic Cues', '', true, false], ['---'], ['', 'Sensor: MacBook Accelerometer', '', false, true], ['---'], ['', 'Settings…', '⌘,', false, false], ['', 'Quit Nomas Motion', '⌘Q', false, false]]
    .map((r, i) => r[0] === '---' ? rect(`S-${i}`, 0, 0, 260, 1, { fill: dark ? '#FFFFFF22' : '#16171C1C' })
      : frame(`R-${i}`, 0, 0, 274, 28, { cornerRadius: 7, fill: r[3] ? (dark ? '#0A84FF' : '#007AFF') : 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
          txt('L', `${r[0] ? r[0] + ' ' : '   '}${r[1]}`, { size: 13, weight: r[3] ? 600 : 400, fill: r[3] ? '#FFFFFF' : r[4] ? (dark ? '#FFFFFF70' : '#16171C80') : (dark ? '#F5F6FA' : '#16171C') }),
          ...(r[2] ? [txt('K', r[2], { size: 12, fill: r[3] ? '#FFFFFFCC' : (dark ? '#FFFFFF66' : '#16171C70') })] : []),
        ])));
  const dock = (name, x, y, dark = true) => comp(name, x, y, 424, 62, {
    cornerRadius: 20, fill: dark ? '#1E202888' : '#FFFFFF66', stroke: dark ? '#FFFFFF2E' : '#FFFFFF88', strokeWeight: 1,
    layout: 'horizontal', gap: 10, mainAlign: 'center', crossAlign: 'center', padding: [6, 12, 6, 12],
  }, [['Finder', '#2196F3', 'F', true], ['Safari', '#007AFF', 'S', false], ['Messages', '#28CD41', 'M', true], ['Mail', '#0A84FF', 'E', false], ['Notes', '#F5B82E', 'N', true], ['Terminal', '#1E2028', '>_', false], ['Settings', '#8E8E93', '⚙', false]]
    .map(([l, bg, s, on]) => frame(`D/${l}`, 0, 0, 46, 50, { fill: 'none', layout: 'vertical', gap: 3, mainAlign: 'center', crossAlign: 'center' }, [
      frame('I', 0, 0, 42, 42, { cornerRadius: 11, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('G', s, { size: s.length > 1 ? 14 : 18, weight: 700, fill: '#FFFFFF' })]),
      ellipse('Dot', 0, 0, 4, 4, { fill: on ? (dark ? '#FFFFFFDD' : '#16171CAA') : 'none' }),
    ])));
  const macWin = (name, x, y, w, h, title, bodyChildren) => comp(name, x, y, w, h, { cornerRadius: 14, fill: { $var: 'Surface/Window' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, clip: true }, [
    frame('Titlebar', 0, 0, w, 38, { fill: { $var: 'Surface/Sidebar' }, stroke: { $var: 'Stroke/Separator' }, strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [...lights(), txt('WT', title, { x: Math.round(w / 2 - 170), y: 11, width: 340, size: 13, weight: 600, align: 'center' })]),
    frame('Sidebar', 0, 38, 186, h - 38, { fill: { $var: 'Surface/Sidebar' }, stroke: { $var: 'Stroke/Separator' }, strokeRightWeight: 1, strokeSides: [false, true, false, false], layout: 'vertical', gap: 4, padding: [14, 10, 14, 10] }, [
      txt('G', 'Favorites', { size: 11, weight: 700, fill: { $var: 'Label/Tertiary' } }),
      frame('Act', 0, 0, 166, 30, { cornerRadius: 7, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('L', 'Overview', { size: 13, weight: 600, fill: '#FFFFFF' })]),
      ...['Displays', 'Accessibility', 'Control Center', 'Login Items'].map(l => frame(`I-${l}`, 0, 0, 166, 28, { fill: 'none', layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('L', l, { size: 13, fill: { $var: 'Label/Secondary' } })])),
    ]),
    frame('Content', 186, 38, w - 186, h - 38, { fill: 'none', layout: 'vertical', gap: 14, padding: 22 }, bodyChildren),
  ]);
  const macNotif = (name, x, y, dark = false) => comp(name, x, y, 344, 72, { cornerRadius: 18, fill: dark ? '#1E2028D8' : '#FFFFFFCC', stroke: dark ? '#FFFFFF2B' : '#FFFFFFD0', strokeWeight: 1, layout: 'horizontal', gap: 12, crossAlign: 'center', padding: [12, 14, 12, 14] }, [
    frame('I', 0, 0, 38, 38, { cornerRadius: 10, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('S', '●', { size: 16, weight: 700, fill: '#FFFFFF' })]),
    frame('Tx', 0, 0, 260, 44, { fill: 'none', layout: 'vertical', gap: 2 }, [
      frame('Top', 0, 0, 260, 18, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [txt('T', 'Nomas Motion', { size: 13.5, weight: 600, fill: dark ? '#FFFFFF' : '#16171C' }), txt('Tm', 'now', { size: 11.5, fill: dark ? '#FFFFFF88' : '#16171C77' })]),
      txt('B', 'Automatic cues active — 48 side-rail dots.', { width: 260, size: 12.5, fill: dark ? '#FFFFFFCC' : '#16171CAA' }),
    ]),
  ]);
  const macAlert = (name, x, y, stacked = false) => comp(name, x, y, 276, stacked ? 256 : 196, { cornerRadius: 20, fill: { $var: 'Surface/Window' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'vertical', gap: 12, crossAlign: 'center', padding: [20, 18, 16, 18] }, [
    frame('B', 0, 0, 44, 44, { cornerRadius: 12, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('S', '!', { size: 22, weight: 700, fill: '#FFFFFF' })]),
    txt('T', 'Save changes to document?', { width: 240, size: 15, weight: 700, align: 'center' }),
    txt('M', 'Your changes will be lost if you close without saving.', { width: 240, size: 12.5, fill: { $var: 'Label/Secondary' }, align: 'center' }),
    stacked
      ? frame('A', 0, 0, 240, 96, { fill: 'none', layout: 'vertical', gap: 6 }, [btn('Save', { w: 240, label: 'Save' }), btn('Del', { style: 'Destructive', w: 240, label: 'Delete Draft' }), btn('Can', { style: 'Secondary', w: 240, label: 'Cancel' })])
      : frame('A', 0, 0, 240, 28, { fill: 'none', layout: 'horizontal', gap: 8 }, [btn('Can', { style: 'Secondary', w: 116, label: 'Cancel' }), btn('Save', { w: 116, label: 'Save' })]),
  ]);

  const swatches = [['Accent', 'Fill/Accent'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Yellow', 'Fill/Yellow'], ['Window', 'Surface/Window'], ['Sidebar', 'Surface/Sidebar'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary']];
  return [
    ...colorVars([
      ['Label/Primary', '#16171C', '#F5F6FA'], ['Label/Secondary', '#16171CA6', '#F5F6FAA6'], ['Label/Tertiary', '#16171C5C', '#F5F6FA5C'],
      ['Surface/Window', '#FBFBFEEB', '#1E2028EB'], ['Surface/Sidebar', '#F2F3F8E0', '#252834E0'], ['Surface/Card', '#FFFFFF', '#2A2D39'],
      ['Surface/Control', '#FFFFFF', '#343846'], ['Surface/Glass', '#FFFFFFA8', '#1E2028A8'], ['Fill/Accent', '#007AFF', '#0A84FF'],
      ['Fill/Green', '#28CD41', '#30D158'], ['Fill/Red', '#FF3B30', '#FF453A'], ['Fill/Yellow', '#FFCC00', '#FFD60A'],
      ['Stroke/Separator', '#16171C1F', '#FFFFFF22'], ['Stroke/GlassRim', '#FFFFFFB8', '#FFFFFF36'],
    ]),
    { command: 'page.rename', params: { name: 'Colors & Materials' } },
    { command: 'page.setBackground', params: { color: '#14161D' } },
    { command: 'node.create', params: { type: 'section', name: 'Colors & Liquid Glass Materials', x: 0, y: 0, width: 1420, height: 820, props: { fill: '#14161D' }, children: [
      pageHeader('macOS 27 — Colors & Liquid Glass Materials', 'Native FigCraft variable collection (Light & Dark modes) + Liquid Glass tiers.'),
      paletteBoard(48, false, swatches, '#ECEEF4'), paletteBoard(720, true, swatches),
      glassShowcase(['#24344D', '#4B3A54', '#C48A62'], [['Ultrathin Glass', '#FFFFFF38', '#FFFFFF66', '#FFFFFF'], ['Regular Light Glass', '#FFFFFFA6', '#FFFFFFCC', '#16171C'], ['Regular Dark Glass', '#1B1D269E', '#FFFFFF33', '#FFFFFF'], ['Thick Frosted Glass', '#F5F6FAD8', '#FFFFFFE0', '#16171C']], 'Backdrop blur + specular rim stroke'),
    ] } },

    { command: 'page.add', params: { name: 'Buttons & Toggles' } },
    { command: 'page.setBackground', params: { color: '#14161D' } },
    { command: 'node.create', params: { type: 'section', name: 'Buttons & Toggles', x: 0, y: 0, width: 1360, height: 760, props: { fill: '#14161D' }, children: [pageHeader('Buttons & Toggles', 'Push Buttons, Switches, Checkboxes, Radio Buttons & Segmented Controls.'), controlsBoard(48, false), controlsBoard(692, true)] } },

    { command: 'page.add', params: { name: 'Inputs, Sliders & Progress' } },
    { command: 'page.setBackground', params: { color: '#14161D' } },
    { command: 'node.create', params: { type: 'section', name: 'Inputs, Sliders & Progress', x: 0, y: 0, width: 1360, height: 640, props: { fill: '#14161D' }, children: [pageHeader('Inputs, Sliders & Progress', 'Text fields, Search fields, Pop-up buttons, Sliders, and Progress bars.'), inputsBoard(48, false), inputsBoard(692, true)] } },

    { command: 'page.add', params: { name: 'Menu Bar, Menus & Dock' } },
    { command: 'page.setBackground', params: { color: '#14161D' } },
    { command: 'node.create', params: { type: 'section', name: 'Menu Bar, Menus & Dock', x: 0, y: 0, width: 1380, height: 760, props: { fill: '#14161D' }, children: [pageHeader('Menu Bar, Dropdown Menus & Frosted Dock', 'Light & Dark Menu Bars, Dropdown Menus, and floating macOS Docks.'), menuBar('MenuBar/OverDark', 48, 142, true), menuBar('MenuBar/OverLight', 48, 186, false), dropdown(48, false), dropdown(366, true), dock('Dock/Dark', 48, 520, true), dock('Dock/Light', 48, 608, false)] } },

    { command: 'page.add', params: { name: 'Windows, Alerts & Notifications' } },
    { command: 'page.setBackground', params: { color: '#14161D' } },
    { command: 'node.create', params: { type: 'section', name: 'Windows, Alerts & Notifications', x: 0, y: 0, width: 1520, height: 1080, props: { fill: '#14161D' }, children: [
      pageHeader('Windows, Alerts & Notifications', 'Native macOS Windows, Terminal, System Alerts, and Notification Banners.'),
      macWin('Window/Settings-Light', 48, 140, 680, 420, 'Accessibility — Motion', [
        txt('H', 'Vehicle Motion Cues', { size: 18, weight: 700 }),
        frame('C1', 0, 0, 450, 64, { cornerRadius: 12, fill: { $var: 'Surface/Card' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 16, 12, 16] }, [txt('T', 'Show Vehicle Motion Cues', { size: 14, weight: 600 }), sw('Sw', 'Green')]),
        frame('C2', 0, 0, 450, 64, { cornerRadius: 12, fill: { $var: 'Surface/Card' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 16, 12, 16] }, [txt('T', 'Speed multiplier', { size: 14, weight: 600 }), seg('Seg', ['Less', 'Default', 'More'], 1)]),
      ]),
      comp('Window/Terminal-Dark', 764, 140, 700, 420, { cornerRadius: 14, fill: '#161820', stroke: '#FFFFFF24', strokeWeight: 1, clip: true }, [
        frame('TB', 0, 0, 700, 38, { fill: '#222530', stroke: '#FFFFFF18', strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [...lights(), txt('T', 'nomas-motion — zsh — 88×24', { x: 240, y: 11, width: 220, size: 13, weight: 600, fill: '#E2E8F0', align: 'center' })]),
        frame('Body', 0, 38, 700, 382, { fill: 'none', layout: 'vertical', gap: 8, padding: 20 }, [
          txt('L1', '~/Code $ git clone https://github.com/jcllobet/nomas-motion.git', { family: MONO, size: 13, fill: '#5DF577' }),
          txt('L2', '✓ Built Nomas Motion.app (Apple Silicon native)', { family: MONO, size: 13, fill: '#E2E8F0' }),
          txt('L3', '→ Running in menu bar. Automatic Cues ready.', { family: MONO, size: 13, fill: '#78A9FF' }),
        ]),
      ]),
      macAlert('Alert/SideBySide', 48, 600, false), macAlert('Alert/StackedDestructive', 356, 600, true),
      macNotif('Notification/Light', 680, 600, false), macNotif('Notification/Dark', 680, 692, true),
    ] } },

    { command: 'page.add', params: { name: 'Desktop Examples' } },
    { command: 'page.setBackground', params: { color: '#14161D' } },
    { command: 'node.create', params: { type: 'section', name: 'Desktop Examples (1280×720)', x: 0, y: 0, width: 2700, height: 920, props: { fill: '#14161D' }, children: [
      pageHeader('Full macOS 27 Desktop Templates (Light & Dark)', '1280×720 desktop scenes built purely from native FigCraft layers.'),
      frame('Desktop/Dark-1280x720', 48, 140, 1280, 720, { cornerRadius: 14, clip: true, fills: [{ type: 'linearGradient', stops: ['#1A2438', '#29314A', '#47364A'], from: [0, 0], to: [1, 1] }] }, [
        menuBar('DD/MB', 0, 0, true), macWin('DD/Win', 120, 88, 760, 510, 'Notes — Chapter 4 Reading Notes', [txt('H', 'Reading comfortably on the move', { size: 22, weight: 700 }), txt('P', 'Subtle edge cues restore visual balance without covering your work.', { width: 520, size: 14, fill: { $var: 'Label/Secondary' } })]),
        macNotif('DD/Notif', 920, 42, true), dock('DD/Dock', 428, 646, true),
      ]),
      frame('Desktop/Light-1280x720', 1368, 140, 1280, 720, { cornerRadius: 14, clip: true, fills: [{ type: 'linearGradient', stops: ['#DCE5F2', '#EAE6F0', '#F3E5DA'], from: [0, 0], to: [1, 1] }] }, [
        menuBar('DL/MB', 0, 0, false), macWin('DL/Win', 120, 88, 760, 510, 'System Settings — Motion', [txt('H', 'Vehicle Motion Cues', { size: 20, weight: 700 }), seg('DL/Seg', ['Min', 'Less', 'Default', 'More', 'Max'], 2)]),
        macNotif('DL/Notif', 920, 42, false), dock('DL/Dock', 428, 646, false),
      ]),
    ] } },
  ];
}

const TARGETS = {
  ios: { file: join(HERE, 'ios/ios-ui-kit.figcraft'), build: iosCommands, darkTargets: [[0, 2]], desc: 'Nanoframes iOS 27 Liquid Glass UI Kit (clean-room native FigCraft)' },
  macos: { file: join(HERE, 'macos/macos-ui-kit.figcraft'), build: macosCommands, darkTargets: [[0, 2], [1, 2], [2, 2], [5, 1]], desc: 'Nanoframes macOS 27 Liquid Glass UI Kit (clean-room native FigCraft)' },
};

async function buildTarget(key, customOut) {
  const spec = TARGETS[key], outFile = resolve(customOut || spec.file);
  const work = await mkdtemp(join(tmpdir(), `nf-${key}-fc-`));
  try {
    const s1 = join(work, 'build.json');
    await writeFile(s1, JSON.stringify(spec.build()));
    const { stdout } = await runFigcraft(['run', s1, '--out', outFile]);
    const sections = stdout.split('\n').filter(l => l.trim().startsWith('{')).map(l => JSON.parse(l)).filter(r => r.command === 'node.create').map(r => r.result);
    const post = spec.darkTargets.map(([si, ci]) => sections[si]?.children?.[ci]?.id).filter(Boolean).map(id => ({ command: 'variable.setMode', params: { ids: [id], collection: 'Colors', mode: 'Dark' } }));
    post.push({ command: 'library.publish', params: { description: spec.desc } });
    const s2 = join(work, 'post.json');
    await writeFile(s2, JSON.stringify(post));
    await runFigcraft(['run', s2, '--in', outFile, '--out', outFile, '--in-place']);
    const { stdout: info } = await runFigcraft(['info', outFile]);
    console.log(info);
  } finally { await rm(work, { recursive: true, force: true }); }
}

const [target = 'all', ...rest] = process.argv.slice(2);
const outIdx = rest.indexOf('--out');
const outArg = outIdx >= 0 ? rest[outIdx + 1] : null;
if (!['ios', 'macos', 'all'].includes(target)) throw new Error('Usage: node kits/build-figcraft.mjs <ios|macos|all> [--out FILE.figcraft]');
for (const k of target === 'all' ? ['ios', 'macos'] : [target]) await buildTarget(k, target === 'all' ? null : outArg);
