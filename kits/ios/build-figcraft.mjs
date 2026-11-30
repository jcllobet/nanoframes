import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERIF, buildFigcraftKit, comp, ellipse, frame, pageHeader, rect, txt } from '../figcraft-dsl.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const outFile = resolve(process.argv[2] || join(HERE, 'ios-ui-kit.figcraft'));

function statusBarComp(name, x, y, darkText = true) {
  const fg = darkText ? '#121116' : '#FFFFFF';
  return comp(name, x, y, 393, 54, { fill: 'none' }, [
    txt('Time', '9:41', { x: 30, y: 18, size: 16, weight: 700, fill: fg }),
    frame('DynamicIsland', 135, 11, 123, 36, { cornerRadius: 18, fill: '#000000' }, [
      ellipse('Lens', 99, 12.5, 11, 11, { fill: '#1C2A48', stroke: '#3D5A9966', strokeWeight: 1 }),
    ]),
    // Cellular bars + WiFi dot + Battery
    rect('Sig1', 302, 27, 3, 5, { cornerRadius: 1, fill: fg }),
    rect('Sig2', 307, 25, 3, 7, { cornerRadius: 1, fill: fg }),
    rect('Sig3', 312, 22, 3, 10, { cornerRadius: 1, fill: fg }),
    rect('Sig4', 317, 19, 3, 13, { cornerRadius: 1, fill: fg }),
    ellipse('WifiDot', 329, 24, 6, 6, { fill: fg }),
    frame('Battery', 343, 20, 24, 12, { cornerRadius: 3.5, fill: 'none', stroke: fg, strokeWeight: 1.2 }, [
      rect('Charge', 2, 2, 18, 8, { cornerRadius: 1.8, fill: fg }),
    ]),
    rect('BattCap', 368, 24, 2, 4, { cornerRadius: 1, fill: fg }),
  ]);
}

function homeIndicatorComp(name, x, y, light = false) {
  return comp(name, x, y, 393, 26, { fill: 'none' }, [
    rect('Pill', 127, 13, 139, 5, { cornerRadius: 2.5, fill: light ? '#FFFFFFDD' : '#121116DD' }),
  ]);
}

function liveActivityComp(name, x, y) {
  return comp(name, x, y, 361, 74, {
    cornerRadius: 34, cornerSmoothing: 0.6, fill: '#08090C',
    stroke: '#FFFFFF24', strokeWeight: 1,
    layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 18, 12, 16],
    effects: [{ type: 'dropShadow', color: '#00000066', offset: [0, 14], radius: 32, spread: 0 }],
  }, [
    frame('Left', 0, 0, 236, 42, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center' }, [
      frame('Badge', 0, 0, 38, 38, { cornerRadius: 11, fills: [{ type: 'linearGradient', stops: ['#7A3A75', '#481D45'], from: [0, 0], to: [1, 1] }], layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
        txt('P', 'P', { size: 17, weight: 700, fill: '#FFFFFF' }),
      ]),
      frame('Meta', 0, 0, 182, 36, { fill: 'none', layout: 'vertical', gap: 2 }, [
        txt('T', 'Friday at Sam’s', { size: 13.5, weight: 700, fill: '#FFFFFF' }),
        txt('S', '4 of 6 dishes claimed', { size: 12, fill: '#FFFFFFAA' }),
      ]),
    ]),
    txt('Stat', '2 left', { size: 13.5, weight: 700, fill: '#4ADE80' }),
  ]);
}

function notifBannerComp(name, x, y, { title = 'Friday Friends', msg = 'Sam: Grab a dish for Friday — no sign-up!', badgeBg = '#24C844', badgeGlyph = 'M', dark = false } = {}) {
  return comp(name, x, y, 369, 76, {
    cornerRadius: 26, cornerSmoothing: 0.6,
    fill: dark ? '#201C2CD9' : '#FFFFFFDF',
    stroke: dark ? '#FFFFFF30' : '#FFFFFFEE',
    strokeWeight: 1,
    layout: 'horizontal', gap: 12, crossAlign: 'center', padding: [12, 15, 12, 14],
    effects: [{ type: 'backgroundBlur', radius: 32 }, { type: 'dropShadow', color: '#00000033', offset: [0, 14], radius: 32, spread: 0 }],
  }, [
    frame('AppIcon', 0, 0, 42, 42, { cornerRadius: 11, cornerSmoothing: 0.6, fill: badgeBg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
      txt('G', badgeGlyph, { size: 18, weight: 700, fill: '#FFFFFF' }),
    ]),
    frame('Body', 0, 0, 286, 46, { fill: 'none', layout: 'vertical', gap: 3 }, [
      frame('Top', 0, 0, 286, 18, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [
        txt('Title', title, { size: 14, weight: 700, fill: dark ? '#FFFFFF' : '#121116' }),
        txt('Time', 'now', { size: 12, fill: dark ? '#FFFFFF99' : '#12111688' }),
      ]),
      txt('Msg', msg, { width: 286, size: 13, fill: dark ? '#FFFFFFDE' : '#121116CC' }),
    ]),
  ]);
}

function safariBarComp(name, x, y, domain = 'potluck.app/friday-sams') {
  return comp(name, x, y, 365, 42, { fill: 'none', layout: 'horizontal', gap: 8, crossAlign: 'center' }, [
    frame('Back', 0, 0, 40, 40, { cornerRadius: 20, fill: '#FFFFFFCC', stroke: '#FFFFFFEE', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', effects: [{ type: 'dropShadow', color: '#0000001F', offset: [0, 6], radius: 16, spread: 0 }] }, [
      txt('L', '‹', { size: 22, weight: 500, fill: '#121116' }),
    ]),
    frame('URL', 0, 0, 221, 40, { cornerRadius: 20, fill: '#FFFFFFCC', stroke: '#FFFFFFEE', strokeWeight: 1, layout: 'horizontal', gap: 6, mainAlign: 'center', crossAlign: 'center', effects: [{ type: 'dropShadow', color: '#0000001F', offset: [0, 6], radius: 16, spread: 0 }] }, [
      txt('Domain', domain, { size: 13.5, weight: 500, fill: '#121116' }),
    ]),
    frame('Share', 0, 0, 40, 40, { cornerRadius: 20, fill: '#FFFFFFCC', stroke: '#FFFFFFEE', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', effects: [{ type: 'dropShadow', color: '#0000001F', offset: [0, 6], radius: 16, spread: 0 }] }, [
      txt('S', '↑', { size: 17, weight: 600, fill: '#121116' }),
    ]),
    frame('Tabs', 0, 0, 40, 40, { cornerRadius: 20, fill: '#FFFFFFCC', stroke: '#FFFFFFEE', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', effects: [{ type: 'dropShadow', color: '#0000001F', offset: [0, 6], radius: 16, spread: 0 }] }, [
      rect('TabBox', 0, 0, 14, 14, { cornerRadius: 3, fill: 'none', stroke: '#121116', strokeWeight: 1.6 }),
    ]),
  ]);
}

function keyboardComp(name, x, y, actionLabel = 'Claim') {
  const key = (ch, w = 33, bg = '#FFFFFFF2', fg = '#121116', size = 18, weight = 400) =>
    frame(`K-${ch}`, 0, 0, w, 42, {
      cornerRadius: 7, fill: bg,
      layout: 'horizontal', mainAlign: 'center', crossAlign: 'center',
      effects: [{ type: 'dropShadow', color: '#00000038', offset: [0, 1], radius: 1, spread: 0 }],
    }, [txt('L', ch, { size, weight, fill: fg })]);

  return comp(name, x, y, 393, 294, {
    fill: '#D4D6DFE6',
    stroke: '#FFFFFFB0',
    strokeTopWeight: 1,
    strokeSides: [true, false, false, false],
    layout: 'vertical', gap: 9, padding: [8, 6, 26, 6],
    effects: [{ type: 'backgroundBlur', radius: 28 }],
  }, [
    frame('Suggestions', 0, 0, 381, 28, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceAround', crossAlign: 'center' }, [
      txt('S1', '“Priya”', { size: 14, weight: 500, fill: '#121116' }),
      txt('S2', 'Hummus', { size: 14, weight: 400, fill: '#121116CC' }),
      txt('S3', 'Dip', { size: 14, weight: 400, fill: '#121116CC' }),
    ]),
    frame('Row1', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 5, mainAlign: 'center' }, 'QWERTYUIOP'.split('').map(c => key(c))),
    frame('Row2', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 5, mainAlign: 'center' }, 'ASDFGHJKL'.split('').map(c => key(c))),
    frame('Row3', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 5, mainAlign: 'center' }, [
      key('⇧', 44, '#AEB3C0', '#121116', 16, 600),
      ...'ZXCVBNM'.split('').map(c => key(c)),
      key('⌫', 44, '#AEB3C0', '#121116', 15, 600),
    ]),
    frame('Row4', 0, 0, 381, 42, { fill: 'none', layout: 'horizontal', gap: 6, mainAlign: 'center' }, [
      key('123', 48, '#AEB3C0', '#121116', 14, 600),
      key('space', 228, '#FFFFFFF2', '#121116', 14, 400),
      key(actionLabel, 88, '#007AFF', '#FFFFFF', 15, 600),
    ]),
  ]);
}

function shareSheetComp(name, x, y, title = 'Friday at Sam’s', subtitle = 'potluck.app/friday-sams · No sign-up') {
  const contacts = [
    ['FF', 'Friday\nFriends', '#2563EB'],
    ['P', 'Priya', '#C2410C'],
    ['M', 'Mia', '#15803D'],
    ['A', 'Alex', '#7C3AED'],
    ['T', 'Tom', '#0F766E'],
  ];
  const apps = [
    ['AirDrop', '#007AFF', '◎'],
    ['Messages', '#24C844', '●'],
    ['Mail', '#0EA5E9', '✉'],
    ['Notes', '#F5B82E', '≡'],
  ];
  return comp(name, x, y, 377, 456, {
    cornerRadius: 36, cornerSmoothing: 0.6,
    fill: '#F6F5FAE8', stroke: '#FFFFFFF5', strokeWeight: 1,
    layout: 'vertical', gap: 15, padding: [10, 16, 22, 16],
    effects: [{ type: 'backgroundBlur', radius: 36 }, { type: 'dropShadow', color: '#00000044', offset: [0, 18], radius: 44, spread: 0 }],
  }, [
    frame('GrabberWrap', 0, 0, 345, 6, { fill: 'none', layout: 'horizontal', mainAlign: 'center' }, [
      rect('Grabber', 0, 0, 38, 5, { cornerRadius: 2.5, fill: '#1C1A2438' }),
    ]),
    frame('Header', 0, 0, 345, 58, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center', stroke: '#1C1A241A', strokeBottomWeight: 1, strokeSides: [false, false, true, false], padding: [0, 0, 10, 0] }, [
      frame('Cover', 0, 0, 48, 48, { cornerRadius: 13, cornerSmoothing: 0.6, fills: [{ type: 'linearGradient', stops: ['#3A1F3E', '#B56B45'], from: [0, 0], to: [1, 1] }], layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
        txt('P', 'P', { size: 20, weight: 700, fill: '#FFFFFF' }),
      ]),
      frame('Meta', 0, 0, 240, 38, { fill: 'none', layout: 'vertical', gap: 2 }, [
        txt('T', title, { size: 15.5, weight: 700, fill: '#121116' }),
        txt('S', subtitle, { size: 12.5, fill: '#12111699' }),
      ]),
      frame('Close', 0, 0, 30, 30, { cornerRadius: 15, fill: '#1C1A241A', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
        txt('X', '×', { size: 18, weight: 600, fill: '#12111699' }),
      ]),
    ]),
    frame('Contacts', 0, 0, 345, 92, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', stroke: '#1C1A241A', strokeBottomWeight: 1, strokeSides: [false, false, true, false], padding: [0, 2, 10, 2] },
      contacts.map(([init, lbl, bg]) => frame(`C-${init}`, 0, 0, 62, 82, { fill: 'none', layout: 'vertical', gap: 6, crossAlign: 'center' }, [
        frame('Orb', 0, 0, 52, 52, { cornerRadius: 26, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
          txt('I', init, { size: 17, weight: 700, fill: '#FFFFFF' }),
        ]),
        txt('N', lbl, { width: 62, size: 10.5, weight: 500, fill: '#121116', align: 'center' }),
      ]))),
    frame('Apps', 0, 0, 345, 86, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceAround', stroke: '#1C1A241A', strokeBottomWeight: 1, strokeSides: [false, false, true, false], padding: [0, 4, 10, 4] },
      apps.map(([lbl, bg, sym]) => frame(`A-${lbl}`, 0, 0, 66, 76, { fill: 'none', layout: 'vertical', gap: 6, crossAlign: 'center' }, [
        frame('Sq', 0, 0, 54, 54, { cornerRadius: 14, cornerSmoothing: 0.6, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
          txt('S', sym, { size: 22, weight: 700, fill: '#FFFFFF' }),
        ]),
        txt('N', lbl, { size: 11, weight: 500, fill: '#121116', align: 'center' }),
      ]))),
    frame('Actions', 0, 0, 345, 98, { cornerRadius: 18, fill: '#FFFFFF', clip: true, layout: 'vertical' }, [
      frame('Copy', 0, 0, 345, 49, { fill: '#007AFF14', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 16, 0, 16], stroke: '#1C1A2418', strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [
        txt('L', 'Copy Link', { size: 15, weight: 600, fill: '#007AFF' }),
        txt('C', '✓', { size: 16, weight: 700, fill: '#007AFF' }),
      ]),
      frame('Add', 0, 0, 345, 49, { fill: '#FFFFFF', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 16, 0, 16] }, [
        txt('L', 'Add to Home Screen', { size: 15, weight: 500, fill: '#121116' }),
        txt('P', '+', { size: 18, weight: 500, fill: '#12111688' }),
      ]),
    ]),
  ]);
}

function alertComp(name, x, y, { title = 'Dip Is Already Covered', msg = 'Priya is bringing hummus. Pick Dessert or Drinks instead?', cancel = 'Cancel', confirm = 'Pick Dessert', stacked = false } = {}) {
  return comp(name, x, y, 296, stacked ? 242 : 178, {
    cornerRadius: 30, cornerSmoothing: 0.6,
    fill: '#FFFFFFEC', stroke: '#FFFFFFF5', strokeWeight: 1,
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
}

function toastComp(name, x, y, text = '✓  You’re bringing Brownies — no 3rd hummus.') {
  return comp(name, x, y, 361, 48, {
    cornerRadius: 24, cornerSmoothing: 0.6,
    fill: '#1C1B24E6', stroke: '#FFFFFF2E', strokeWeight: 1,
    layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', padding: [0, 16, 0, 16],
    effects: [{ type: 'backgroundBlur', radius: 24 }, { type: 'dropShadow', color: '#00000044', offset: [0, 12], radius: 28, spread: 0 }],
  }, [txt('T', text, { size: 13.5, weight: 600, fill: '#FFFFFF' })]);
}

const cmds = [
  // Variable Collection: Colors (Light / Dark)
  { command: 'variable.createCollection', params: { name: 'Colors', modes: ['Light', 'Dark'] } },
  ...[
    ['Label/Primary', '#121116', '#F5F6FA'],
    ['Label/Secondary', '#1211169E', '#F5F6FA9E'],
    ['Label/Tertiary', '#12111652', '#F5F6FA52'],
    ['Surface/Canvas', '#F3F2F7', '#0E0F14'],
    ['Surface/Card', '#FFFFFF', '#1C1E26'],
    ['Surface/Glass', '#FFFFFFC4', '#1E1D28C4'],
    ['Fill/Blue', '#007AFF', '#0A84FF'],
    ['Fill/Green', '#24A148', '#30D158'],
    ['Fill/Red', '#E53935', '#FF453A'],
    ['Fill/Amber', '#C97614', '#FFB340'],
    ['Fill/Plum', '#5C2A58', '#9D5798'],
    ['Stroke/Separator', '#1211161A', '#FFFFFF22'],
  ].map(([name, Light, Dark]) => ({
    command: 'variable.create',
    params: { collection: 'Colors', name, type: 'color', values: { Light, Dark } },
  })),

  // PAGE 1: Colors & Liquid Glass Materials
  { command: 'page.rename', params: { name: 'Colors & Materials' } },
  { command: 'page.setBackground', params: { color: '#0E1016' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'iOS 27 — Colors & Liquid Glass', x: 0, y: 0, width: 1420, height: 820, props: { fill: '#0E1016' },
      children: [
        pageHeader('iOS 27 — Colors & Liquid Glass Materials', 'Clean-room native FigCraft iOS UI kit with Light & Dark variable modes and zero raster dependencies.'),
        frame('Light Palette', 48, 140, 640, 290, { cornerRadius: 20, fill: '#F3F2F7', layout: 'vertical', gap: 14, padding: 24 }, [
          txt('H', 'Light Mode Tokens', { size: 16, weight: 700, fill: '#121116' }),
          frame('Grid', 0, 0, 592, 200, { fill: 'none', layout: 'horizontal', wrap: true, gap: 12 }, [
            ['Blue', 'Fill/Blue'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Amber', 'Fill/Amber'],
            ['Plum', 'Fill/Plum'], ['Canvas', 'Surface/Canvas'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary'],
          ].map(([lbl, v]) => frame(`Sw/${lbl}`, 0, 0, 136, 86, { cornerRadius: 14, fill: '#FFFFFF', stroke: '#00000012', strokeWeight: 1, padding: 10, layout: 'vertical', gap: 6 }, [
            rect('Chip', 0, 0, 116, 42, { cornerRadius: 9, fill: { $var: v } }),
            txt('N', lbl, { size: 12, weight: 600, fill: '#121116' }),
          ]))),
        ]),
        frame('Dark Palette', 720, 140, 640, 290, { cornerRadius: 20, fill: '#181A22', stroke: '#FFFFFF1A', strokeWeight: 1, layout: 'vertical', gap: 14, padding: 24 }, [
          txt('H', 'Dark Mode Tokens (Colors/Dark)', { size: 16, weight: 700, fill: '#F5F6FA' }),
          frame('Grid', 0, 0, 592, 200, { fill: 'none', layout: 'horizontal', wrap: true, gap: 12 }, [
            ['Blue', 'Fill/Blue'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Amber', 'Fill/Amber'],
            ['Plum', 'Fill/Plum'], ['Canvas', 'Surface/Canvas'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary'],
          ].map(([lbl, v]) => frame(`SwD/${lbl}`, 0, 0, 136, 86, { cornerRadius: 14, fill: '#222531', stroke: '#FFFFFF18', strokeWeight: 1, padding: 10, layout: 'vertical', gap: 6 }, [
            rect('Chip', 0, 0, 116, 42, { cornerRadius: 9, fill: { $var: v } }),
            txt('N', lbl, { size: 12, weight: 600, fill: '#F5F6FA' }),
          ]))),
        ]),
        frame('Liquid Glass Strip', 48, 464, 1312, 300, {
          cornerRadius: 24,
          fills: [{ type: 'linearGradient', stops: ['#27192D', '#6B344D', '#D98A4E'], from: [0, 0], to: [1, 1] }],
          layout: 'horizontal', gap: 24, mainAlign: 'center', crossAlign: 'center', padding: 32,
        }, [
          ['Clear Glass', '#FFFFFF34', '#FFFFFF66', '#FFFFFF'],
          ['Regular Light', '#FFFFFFB8', '#FFFFFFEE', '#121116'],
          ['Regular Dark', '#1B1824B0', '#FFFFFF36', '#FFFFFF'],
          ['Elevated Sheet', '#F6F5FAE8', '#FFFFFFF5', '#121116'],
        ].map(([lbl, bg, rim, fg]) => comp(`Material/${lbl}`, 0, 0, 290, 200, {
          cornerRadius: 28, cornerSmoothing: 0.6, fill: bg, stroke: rim, strokeWeight: 1,
          layout: 'vertical', mainAlign: 'spaceBetween', padding: 22,
          effects: [{ type: 'backgroundBlur', radius: 32 }, { type: 'dropShadow', color: '#0000003A', offset: [0, 14], radius: 32, spread: 0 }],
        }, [
          txt('T', lbl, { size: 16, weight: 700, fill: fg }),
          txt('D', 'iOS 27 Liquid Glass surface', { size: 12.5, fill: fg }),
        ]))),
      ],
    },
  },

  // PAGE 2: System Chrome & Bars
  { command: 'page.add', params: { name: 'System Chrome & Bars' } },
  { command: 'page.setBackground', params: { color: '#0E1016' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'System Chrome & Bars', x: 0, y: 0, width: 1360, height: 760, props: { fill: '#0E1016' },
      children: [
        pageHeader('System Chrome, Dynamic Island & Bars', 'Reusable Status Bars (Light/Dark), Live Activity, Floating Safari Bar, and Home Indicators.'),
        frame('LightChromeStage', 48, 140, 440, 560, { cornerRadius: 24, fill: '#F3F2F7', layout: 'vertical', gap: 24, crossAlign: 'center', padding: 22 }, [
          txt('L', 'On Light Surface', { size: 14, weight: 700, fill: '#121116' }),
          statusBarComp('StatusBar/Light', 0, 0, true),
          safariBarComp('SafariBar/Floating', 0, 0),
          homeIndicatorComp('HomeIndicator/Dark', 0, 0, false),
        ]),
        frame('DarkChromeStage', 520, 140, 440, 560, {
          cornerRadius: 24,
          fills: [{ type: 'linearGradient', stops: ['#1C1829', '#2E2034', '#4B2E3F'], from: [0, 0], to: [1, 1] }],
          layout: 'vertical', gap: 24, crossAlign: 'center', padding: 22,
        }, [
          txt('L', 'On Dark / Hero Surface', { size: 14, weight: 700, fill: '#FFFFFF' }),
          statusBarComp('StatusBar/Dark', 0, 0, false),
          liveActivityComp('DynamicIsland/LiveActivity', 0, 0),
          toastComp('Toast/DarkGlass', 0, 0),
          homeIndicatorComp('HomeIndicator/Light', 0, 0, true),
        ]),
      ],
    },
  },

  // PAGE 3: Notifications, Alerts & Share Sheet
  { command: 'page.add', params: { name: 'Notifications, Alerts & Sheets' } },
  { command: 'page.setBackground', params: { color: '#0E1016' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Notifications, Alerts & Sheets', x: 0, y: 0, width: 1420, height: 860, props: { fill: '#0E1016' },
      children: [
        pageHeader('Notifications, Alerts & Share Sheet', 'Native iOS 27 Liquid Glass overlays — zero SF-Symbol tofu, 100% editable.'),
        frame('OverlayCanvas', 48, 140, 1320, 660, {
          cornerRadius: 26,
          fills: [{ type: 'linearGradient', stops: ['#241C32', '#352640', '#5E3B4A'], from: [0, 0], to: [1, 1] }],
        }, [
          notifBannerComp('Notification/Light', 36, 36, { dark: false }),
          notifBannerComp('Notification/Dark', 36, 132, { title: 'Potluck · Live update', msg: 'Mia claimed Focaccia — 2 dishes still needed.', badgeBg: '#5C2A58', badgeGlyph: 'P', dark: true }),
          alertComp('Alert/SideBySide', 36, 240, { stacked: false }),
          alertComp('Alert/Stacked', 360, 240, { title: 'Remove Dish?', msg: 'Other guests will see this slot reopen.', cancel: 'Remove', confirm: 'Keep Dish', stacked: true }),
          shareSheetComp('ShareSheet/LiquidGlass', 892, 168),
        ]),
      ],
    },
  },

  // PAGE 4: Keyboard & Controls
  { command: 'page.add', params: { name: 'Keyboard & Controls' } },
  { command: 'page.setBackground', params: { color: '#0E1016' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Keyboard & Controls', x: 0, y: 0, width: 1360, height: 680, props: { fill: '#0E1016' },
      children: [
        pageHeader('System Keyboard & Controls', 'iPhone 393px Liquid Glass QWERTY keyboard, buttons, pills, toggles, and text fields.'),
        keyboardComp('Keyboard/iPhoneLight', 48, 150, 'Claim'),
        frame('ControlsBoard', 484, 150, 560, 440, { cornerRadius: 22, fill: '#F3F2F7', layout: 'vertical', gap: 18, padding: 26 }, [
          txt('H1', 'Primary CTA, Chips & Switches', { size: 15, weight: 700, fill: '#121116' }),
          comp('Button/PrimaryCTA', 0, 0, 340, 50, { cornerRadius: 25, cornerSmoothing: 0.6, fills: [{ type: 'linearGradient', stops: ['#6F346B', '#4C1F48'], from: [0, 0], to: [0, 1] }], layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
            txt('L', '↑  Share Invite Link', { size: 16, weight: 600, fill: '#FFFFFF' }),
          ]),
          comp('TextField/ValueEntered', 0, 0, 340, 48, { cornerRadius: 14, fill: '#FFFFFF', stroke: '#007AFF', strokeWeight: 1.5, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 14, 0, 14] }, [
            txt('Val', 'Priya|', { size: 16, weight: 500, fill: '#121116' }),
            txt('Role', 'Guest', { size: 13, fill: '#12111688' }),
          ]),
          frame('Pills', 0, 0, 340, 34, { fill: 'none', layout: 'horizontal', gap: 10, crossAlign: 'center' }, [
            comp('Chip/Open', 0, 0, 68, 28, { cornerRadius: 14, fill: '#FFF4E2', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Open', { size: 13, weight: 600, fill: '#A85B06' })]),
            comp('Chip/Claim', 0, 0, 74, 28, { cornerRadius: 14, fill: '#5C2A58', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Claim', { size: 13, weight: 600, fill: '#FFFFFF' })]),
            comp('Chip/Claimed', 0, 0, 92, 28, { cornerRadius: 14, fill: '#E7F6EC', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', '✓ Claimed', { size: 13, weight: 600, fill: '#1E7A38' })]),
            comp('Chip/Taken', 0, 0, 72, 28, { cornerRadius: 14, fill: '#FFE5E3', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Taken', { size: 13, weight: 600, fill: '#C62828' })]),
          ]),
        ]),
      ],
    },
  },

  // PAGE 5: Full System Screens (Lock Screen & iMessage)
  { command: 'page.add', params: { name: 'System Screens' } },
  { command: 'page.setBackground', params: { color: '#0E1016' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Full System Screens (393×852)', x: 0, y: 0, width: 1000, height: 1060, props: { fill: '#0E1016' },
      children: [
        pageHeader('System Screens (393×852)', 'Lock Screen + Notification Stack and iMessage Group Chat — built natively in FigCraft.', 900),
        comp('Screen/LockScreen', 48, 140, 393, 852, {
          cornerRadius: 53, cornerSmoothing: 0.6, clip: true,
          fills: [{ type: 'linearGradient', stops: ['#171A2E', '#2A1D38', '#4F3546', '#181E2B'], from: [0, 0], to: [0.8, 1] }],
          stroke: '#5C5A64', strokeWeight: 2,
        }, [
          statusBarComp('LS/Status', 0, 0, false),
          txt('Date', 'Friday, December 4', { x: 0, y: 84, width: 393, size: 19, weight: 500, fill: '#FFFFFFE8', align: 'center' }),
          txt('Clock', '9:41', { x: 0, y: 112, width: 393, size: 88, weight: 700, fill: '#FFFFFF', align: 'center' }),
          notifBannerComp('LS/Notif1', 12, 566, { title: 'Friday Friends', msg: 'Sam: Grab a dish for Friday — no sign-up!', badgeBg: '#24C844', badgeGlyph: 'M', dark: true }),
          notifBannerComp('LS/Notif2', 12, 654, { title: 'Potluck', msg: 'Mia claimed Focaccia — 2 dishes open.', badgeBg: '#5C2A58', badgeGlyph: 'P', dark: true }),
          frame('Flash', 40, 760, 48, 48, { cornerRadius: 24, fill: '#1C1A2688', stroke: '#FFFFFF33', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('F', '☀', { size: 18, fill: '#FFFFFF' })]),
          frame('Cam', 305, 760, 48, 48, { cornerRadius: 24, fill: '#1C1A2688', stroke: '#FFFFFF33', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('C', '◎', { size: 18, fill: '#FFFFFF' })]),
          homeIndicatorComp('LS/Home', 0, 826, true),
        ]),
        comp('Screen/iMessage', 486, 140, 393, 852, {
          cornerRadius: 53, cornerSmoothing: 0.6, clip: true, fill: '#F8F9FC', stroke: '#5C5A64', strokeWeight: 2,
        }, [
          statusBarComp('IM/Status', 0, 0, true),
          notifBannerComp('IM/Banner', 12, 58, { title: 'Friday Friends', msg: 'Sam: Grab a dish for Friday — no sign-up!', badgeBg: '#24C844', badgeGlyph: 'M', dark: false }),
          frame('NavBar', 14, 148, 365, 36, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [
            frame('Back', 0, 0, 58, 34, { cornerRadius: 17, fill: '#FFFFFFD8', stroke: '#00000012', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('B', '‹ 12', { size: 14, weight: 600, fill: '#007AFF' })]),
            frame('Group', 0, 0, 152, 34, { cornerRadius: 17, fill: '#FFFFFFD8', stroke: '#00000012', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('G', 'Friday Friends', { size: 13.5, weight: 600, fill: '#121116' })]),
            frame('FT', 0, 0, 36, 36, { cornerRadius: 18, fill: '#FFFFFFD8', stroke: '#00000012', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('V', '▶', { size: 13, weight: 600, fill: '#007AFF' })]),
          ]),
          txt('Stamp', 'Today 6:14 PM', { x: 0, y: 204, width: 393, size: 11.5, weight: 500, fill: '#1211167A', align: 'center' }),
          txt('S1', 'Alex', { x: 24, y: 230, size: 11.5, weight: 500, fill: '#1211167A' }),
          frame('B1', 16, 248, 250, 42, { cornerRadius: 18, fill: '#E9E9EE', layout: 'horizontal', crossAlign: 'center', padding: [0, 14, 0, 14] }, [txt('T', 'Should I bring hummus again?', { size: 15, fill: '#121116' })]),
          txt('S2', 'Priya', { x: 24, y: 304, size: 11.5, weight: 500, fill: '#1211167A' }),
          frame('B2', 16, 322, 274, 58, { cornerRadius: 18, fill: '#E9E9EE', layout: 'horizontal', crossAlign: 'center', padding: [8, 14, 8, 14] }, [txt('T', 'Wait, I literally have hummus in my basket right now', { width: 246, size: 15, fill: '#121116' })]),
          frame('B3', 98, 396, 279, 58, { cornerRadius: 18, fills: [{ type: 'linearGradient', stops: ['#1E90FF', '#007AFF'], from: [0, 0], to: [0, 1] }], layout: 'horizontal', crossAlign: 'center', padding: [8, 14, 8, 14] }, [txt('T', 'Not this time — claim a dish here, no app or login needed.', { width: 251, size: 15, fill: '#FFFFFF' })]),
          frame('OGCard', 102, 468, 275, 164, { cornerRadius: 22, cornerSmoothing: 0.6, fill: '#FFFFFF', stroke: '#00000014', strokeWeight: 1, clip: true, layout: 'vertical' }, [
            frame('Art', 0, 0, 275, 108, { fills: [{ type: 'linearGradient', stops: ['#27192D', '#5B2D45', '#C27447'], from: [0, 0], to: [1, 1] }], layout: 'vertical', mainAlign: 'spaceBetween', padding: [14, 16, 14, 16] }, [
              txt('Date', 'Fri, Dec 4 · 7:00 PM', { size: 11, weight: 600, fill: '#FFFFFFCC' }),
              frame('H', 0, 0, 243, 48, { fill: 'none', layout: 'vertical', gap: 2 }, [
                txt('T', 'Friday at Sam’s', { family: SERIF, size: 21, weight: 700, fill: '#FFFFFF' }),
                txt('S', '6 dishes open · Tap to claim', { size: 12.5, fill: '#FFFFFFCC' }),
              ]),
            ]),
            frame('Foot', 0, 0, 275, 56, { fill: '#FFFFFF', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 14, 0, 14] }, [
              frame('D', 0, 0, 160, 34, { fill: 'none', layout: 'vertical', gap: 1 }, [
                txt('P', 'Potluck', { size: 13.5, weight: 700, fill: '#121116' }),
                txt('U', 'potluck.app', { size: 12, fill: '#12111688' }),
              ]),
              frame('Btn', 0, 0, 62, 28, { cornerRadius: 14, fill: '#5C2A58', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('O', 'Open', { size: 12.5, weight: 600, fill: '#FFFFFF' })]),
            ]),
          ]),
          txt('Deliv', 'Delivered', { x: 316, y: 638, size: 11, weight: 500, fill: '#12111680' }),
          frame('Composer', 14, 782, 365, 38, { fill: 'none', layout: 'horizontal', gap: 8, crossAlign: 'center' }, [
            frame('Plus', 0, 0, 36, 36, { cornerRadius: 18, fill: '#FFFFFF', stroke: '#00000018', strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('P', '+', { size: 20, fill: '#12111688' })]),
            frame('Input', 0, 0, 321, 38, { cornerRadius: 19, fill: '#FFFFFF', stroke: '#00000018', strokeWeight: 1, layout: 'horizontal', crossAlign: 'center', padding: [0, 14, 0, 14] }, [txt('I', 'iMessage', { size: 15, fill: '#1211164A' })]),
          ]),
          homeIndicatorComp('IM/Home', 0, 826, false),
        ]),
      ],
    },
  },
];

await buildFigcraftKit(outFile, cmds, {
  darkTargets: [[0, 2]],
  publishDescription: 'Nanoframes iOS 27 Liquid Glass UI Kit (clean-room native FigCraft)',
});
