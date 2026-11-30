import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MONO, buildFigcraftKit, comp, ellipse, frame, pageHeader, rect, txt } from '../figcraft-dsl.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const outFile = resolve(process.argv[2] || join(HERE, 'macos-ui-kit.figcraft'));

function trafficLights(x = 14, y = 13, active = true) {
  const colors = active ? ['#FF5F57', '#FEBC2E', '#28C840'] : ['#6E727D', '#6E727D', '#6E727D'];
  return colors.map((c, i) => ellipse(`light-${i}`, x + i * 20, y, 12, 12, { fill: c, stroke: '#00000024', strokeWeight: 0.5 }));
}

function pushButton(name, x, y, { style = 'Primary', state = 'Default', label = 'Action', w = 104, h = 28 } = {}) {
  const fill = style === 'Primary' ? { $var: 'Fill/Accent' } : style === 'Destructive' ? { $var: 'Fill/Red' } : { $var: 'Surface/Control' };
  const textFill = style === 'Secondary' ? { $var: 'Label/Primary' } : '#FFFFFF';
  const stroke = style === 'Secondary' ? { $var: 'Stroke/Separator' } : 'none';
  return comp(name, x, y, w, h, {
    cornerRadius: 7,
    cornerSmoothing: 0.6,
    fill,
    stroke,
    strokeWeight: style === 'Secondary' ? 1 : 0,
    opacity: state === 'Disabled' ? 0.42 : 1,
    layout: 'horizontal',
    mainAlign: 'center',
    crossAlign: 'center',
    padding: [4, 14, 4, 14],
  }, [txt('Label', label, { size: 13, weight: style === 'Primary' ? 600 : 500, fill: textFill })]);
}

function toggleSwitch(name, x, y, state = 'Off') {
  const fill = state === 'On' ? { $var: 'Fill/Accent' } : state === 'Green' ? { $var: 'Fill/Green' } : '#8E8E9348';
  const knobX = state === 'Off' ? 2 : 18;
  return comp(name, x, y, 38, 22, { cornerRadius: 11, fill }, [
    ellipse('Knob', knobX, 2, 18, 18, { fill: '#FFFFFF' }),
  ]);
}

function checkbox(name, x, y, state = 'Off') {
  const active = state !== 'Off';
  return comp(name, x, y, 18, 18, {
    cornerRadius: 5,
    cornerSmoothing: 0.6,
    fill: active ? { $var: 'Fill/Accent' } : { $var: 'Surface/Control' },
    stroke: active ? 'none' : { $var: 'Stroke/Separator' },
    strokeWeight: 1,
    layout: 'horizontal',
    mainAlign: 'center',
    crossAlign: 'center',
  }, active ? [txt('Mark', state === 'Mixed' ? '−' : '✓', { size: 12, weight: 700, fill: '#FFFFFF' })] : []);
}

function radio(name, x, y, on = false) {
  return comp(name, x, y, 18, 18, {
    cornerRadius: 9,
    fill: on ? { $var: 'Fill/Accent' } : { $var: 'Surface/Control' },
    stroke: on ? 'none' : { $var: 'Stroke/Separator' },
    strokeWeight: 1,
  }, on ? [ellipse('Dot', 5.5, 5.5, 7, 7, { fill: '#FFFFFF' })] : []);
}

function segmentedControl(name, x, y, labels, activeIdx = 0) {
  const itemW = 68;
  const w = labels.length * itemW + 6;
  return comp(name, x, y, w, 28, {
    cornerRadius: 8,
    cornerSmoothing: 0.6,
    fill: '#16171C18',
    layout: 'horizontal',
    gap: 2,
    padding: 3,
    crossAlign: 'center',
  }, labels.map((lbl, i) => frame(`seg-${i}`, 0, 0, itemW, 22, {
    cornerRadius: 6,
    fill: i === activeIdx ? { $var: 'Surface/Control' } : 'none',
    layout: 'horizontal',
    mainAlign: 'center',
    crossAlign: 'center',
  }, [txt('Label', lbl, { size: 12, weight: i === activeIdx ? 600 : 500, fill: i === activeIdx ? { $var: 'Label/Primary' } : { $var: 'Label/Secondary' } })])));
}

function menuBarComp(name, x, y, dark = true, w = 1280) {
  const fg = dark ? '#FFFFFF' : '#16171C';
  const bg = dark ? '#181A2299' : '#FFFFFFAA';
  return comp(name, x, y, w, 28, {
    fill: bg,
    stroke: dark ? '#FFFFFF22' : '#00000014',
    strokeBottomWeight: 1,
    strokeSides: [false, false, true, false],
    layout: 'horizontal',
    mainAlign: 'spaceBetween',
    crossAlign: 'center',
    padding: [0, 16, 0, 16],
  }, [
    frame('Left', 0, 0, 420, 22, { fill: 'none', layout: 'horizontal', gap: 16, crossAlign: 'center' }, [
      txt('Apple', '', { size: 14, weight: 700, fill: fg }),
      txt('App', 'Finder', { size: 13, weight: 700, fill: fg }),
      ...['File', 'Edit', 'View', 'Go', 'Window', 'Help'].map(m => txt(m, m, { size: 13, weight: 500, fill: fg })),
    ]),
    frame('Right', 0, 0, 220, 22, { fill: 'none', layout: 'horizontal', gap: 12, mainAlign: 'max', crossAlign: 'center' }, [
      txt('WiFi', 'Wi-Fi', { size: 12, weight: 500, fill: fg }),
      txt('Clock', 'Fri Dec 4  9:41 AM', { size: 12.5, weight: 500, fill: fg }),
    ]),
  ]);
}

function dockComp(name, x, y, dark = true) {
  const icons = [
    ['Finder', '#2196F3', 'F', true],
    ['Safari', '#007AFF', 'S', false],
    ['Messages', '#28CD41', 'M', true],
    ['Mail', '#0A84FF', 'E', false],
    ['Notes', '#F5B82E', 'N', true],
    ['Terminal', '#1E2028', '>_', false],
    ['Settings', '#8E8E93', '⚙', false],
  ];
  return comp(name, x, y, 424, 62, {
    cornerRadius: 20,
    cornerSmoothing: 0.6,
    fill: dark ? '#1E202888' : '#FFFFFF66',
    stroke: dark ? '#FFFFFF2E' : '#FFFFFF88',
    strokeWeight: 1,
    layout: 'horizontal',
    gap: 10,
    mainAlign: 'center',
    crossAlign: 'center',
    padding: [6, 12, 6, 12],
  }, icons.map(([lbl, bg, sym, running]) => frame(`Dock/${lbl}`, 0, 0, 46, 50, {
    fill: 'none', layout: 'vertical', gap: 3, mainAlign: 'center', crossAlign: 'center',
  }, [
    frame('Icon', 0, 0, 42, 42, { cornerRadius: 11, cornerSmoothing: 0.6, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
      txt('Glyph', sym, { size: sym.length > 1 ? 14 : 18, weight: 700, fill: '#FFFFFF' }),
    ]),
    ellipse('Dot', 0, 0, 4, 4, { fill: running ? (dark ? '#FFFFFFDD' : '#16171CAA') : 'none' }),
  ])));
}

function macWindowComp(name, x, y, w, h, { title = 'Window Title', withSidebar = true, bodyChildren = [] } = {}) {
  const sideW = withSidebar ? 186 : 0;
  return comp(name, x, y, w, h, {
    cornerRadius: 14,
    cornerSmoothing: 0.6,
    fill: { $var: 'Surface/Window' },
    stroke: { $var: 'Stroke/Separator' },
    strokeWeight: 1,
    clip: true,
  }, [
    frame('Titlebar', 0, 0, w, 38, {
      fill: { $var: 'Surface/Sidebar' },
      stroke: { $var: 'Stroke/Separator' },
      strokeBottomWeight: 1,
      strokeSides: [false, false, true, false],
    }, [
      ...trafficLights(14, 13, true),
      txt('WindowTitle', title, { x: Math.round(w / 2 - 170), y: 11, width: 340, size: 13, weight: 600, align: 'center' }),
    ]),
    ...(withSidebar ? [frame('Sidebar', 0, 38, sideW, h - 38, {
      fill: { $var: 'Surface/Sidebar' },
      stroke: { $var: 'Stroke/Separator' },
      strokeRightWeight: 1,
      strokeSides: [false, true, false, false],
      layout: 'vertical',
      gap: 4,
      padding: [14, 10, 14, 10],
    }, [
      txt('Group', 'Favorites', { size: 11, weight: 700, fill: { $var: 'Label/Tertiary' } }),
      frame('Item-Active', 0, 0, sideW - 20, 30, { cornerRadius: 7, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
        txt('Label', 'Overview', { size: 13, weight: 600, fill: '#FFFFFF' }),
      ]),
      ...['Displays', 'Accessibility', 'Control Center', 'Login Items'].map(lbl => frame(`Item-${lbl}`, 0, 0, sideW - 20, 28, { fill: 'none', layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
        txt('Label', lbl, { size: 13, weight: 400, fill: { $var: 'Label/Secondary' } }),
      ])),
    ])] : []),
    frame('Content', sideW, 38, w - sideW, h - 38, { fill: 'none', layout: 'vertical', gap: 14, padding: 22 }, bodyChildren),
  ]);
}

function notifBannerComp(name, x, y, { title = 'Nomas Motion', msg = 'Automatic cues active — 48 side-rail dots.', dark = false } = {}) {
  return comp(name, x, y, 344, 72, {
    cornerRadius: 18,
    cornerSmoothing: 0.6,
    fill: dark ? '#1E2028D8' : '#FFFFFFCC',
    stroke: dark ? '#FFFFFF2B' : '#FFFFFFD0',
    strokeWeight: 1,
    layout: 'horizontal',
    gap: 12,
    crossAlign: 'center',
    padding: [12, 14, 12, 14],
  }, [
    frame('AppIcon', 0, 0, 38, 38, { cornerRadius: 10, cornerSmoothing: 0.6, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
      txt('Sym', '●', { size: 16, weight: 700, fill: '#FFFFFF' }),
    ]),
    frame('Text', 0, 0, 260, 44, { fill: 'none', layout: 'vertical', gap: 2 }, [
      frame('Top', 0, 0, 260, 18, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [
        txt('Title', title, { size: 13.5, weight: 600, fill: dark ? '#FFFFFF' : '#16171C' }),
        txt('Time', 'now', { size: 11.5, weight: 400, fill: dark ? '#FFFFFF88' : '#16171C77' }),
      ]),
      txt('Body', msg, { width: 260, size: 12.5, weight: 400, fill: dark ? '#FFFFFFCC' : '#16171CAA' }),
    ]),
  ]);
}

function alertComp(name, x, y, stacked = false) {
  return comp(name, x, y, 276, stacked ? 256 : 196, {
    cornerRadius: 20,
    cornerSmoothing: 0.6,
    fill: { $var: 'Surface/Window' },
    stroke: { $var: 'Stroke/Separator' },
    strokeWeight: 1,
    layout: 'vertical',
    gap: 12,
    crossAlign: 'center',
    padding: [20, 18, 16, 18],
  }, [
    frame('Badge', 0, 0, 44, 44, { cornerRadius: 12, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [
      txt('Sym', '!', { size: 22, weight: 700, fill: '#FFFFFF' }),
    ]),
    txt('Title', 'Save changes to document?', { width: 240, size: 15, weight: 700, align: 'center' }),
    txt('Msg', 'Your changes will be lost if you close without saving.', { width: 240, size: 12.5, fill: { $var: 'Label/Secondary' }, align: 'center' }),
    stacked
      ? frame('Actions', 0, 0, 240, 96, { fill: 'none', layout: 'vertical', gap: 6 }, [
          frame('Save', 0, 0, 240, 28, { cornerRadius: 7, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Save', { size: 13, weight: 600, fill: '#FFFFFF' })]),
          frame('Del', 0, 0, 240, 28, { cornerRadius: 7, fill: { $var: 'Fill/Red' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Delete Draft', { size: 13, weight: 600, fill: '#FFFFFF' })]),
          frame('Cancel', 0, 0, 240, 28, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Cancel', { size: 13, weight: 500 })]),
        ])
      : frame('Actions', 0, 0, 240, 28, { fill: 'none', layout: 'horizontal', gap: 8 }, [
          frame('Cancel', 0, 0, 116, 28, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Cancel', { size: 13, weight: 500 })]),
          frame('Save', 0, 0, 116, 28, { cornerRadius: 7, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('L', 'Save', { size: 13, weight: 600, fill: '#FFFFFF' })]),
        ]),
  ]);
}

const cmds = [
  // Variable Collections (Light / Dark + Sizes)
  { command: 'variable.createCollection', params: { name: 'Colors', modes: ['Light', 'Dark'] } },
  ...[
    ['Label/Primary', '#16171C', '#F5F6FA'],
    ['Label/Secondary', '#16171CA6', '#F5F6FAA6'],
    ['Label/Tertiary', '#16171C5C', '#F5F6FA5C'],
    ['Surface/Window', '#FBFBFEEB', '#1E2028EB'],
    ['Surface/Sidebar', '#F2F3F8E0', '#252834E0'],
    ['Surface/Card', '#FFFFFF', '#2A2D39'],
    ['Surface/Control', '#FFFFFF', '#343846'],
    ['Surface/Glass', '#FFFFFFA8', '#1E2028A8'],
    ['Fill/Accent', '#007AFF', '#0A84FF'],
    ['Fill/Green', '#28CD41', '#30D158'],
    ['Fill/Red', '#FF3B30', '#FF453A'],
    ['Fill/Yellow', '#FFCC00', '#FFD60A'],
    ['Stroke/Separator', '#16171C1F', '#FFFFFF22'],
    ['Stroke/GlassRim', '#FFFFFFB8', '#FFFFFF36'],
  ].map(([name, Light, Dark]) => ({
    command: 'variable.create',
    params: { collection: 'Colors', name, type: 'color', values: { Light, Dark } },
  })),
  { command: 'variable.createCollection', params: { name: 'Sizes', modes: ['Medium', 'Small', 'Large'] } },
  { command: 'variable.create', params: { collection: 'Sizes', name: 'Control/Height', type: 'number', values: { Medium: 28, Small: 22, Large: 34 } } },
  { command: 'variable.create', params: { collection: 'Sizes', name: 'Control/Radius', type: 'number', values: { Medium: 7, Small: 5, Large: 9 } } },

  // PAGE 1: Colors & Materials
  { command: 'page.rename', params: { name: 'Colors & Materials' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Colors & Liquid Glass Materials', x: 0, y: 0, width: 1420, height: 820, props: { fill: '#14161D' },
      children: [
        pageHeader('macOS 27 — Colors & Liquid Glass Materials', 'Native FigCraft variable collection (Light & Dark modes) + Liquid Glass tiers.'),
        frame('Light Mode Palette', 48, 140, 640, 290, { cornerRadius: 18, fill: '#ECEEF4', layout: 'vertical', gap: 14, padding: 24 }, [
          txt('H', 'Light Mode Tokens', { size: 16, weight: 700, fill: '#16171C' }),
          frame('Swatches', 0, 0, 592, 200, { fill: 'none', layout: 'horizontal', wrap: true, gap: 12 }, [
            ['Accent', 'Fill/Accent'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Yellow', 'Fill/Yellow'],
            ['Window', 'Surface/Window'], ['Sidebar', 'Surface/Sidebar'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary'],
          ].map(([lbl, v]) => frame(`Sw/${lbl}`, 0, 0, 136, 86, { cornerRadius: 12, fill: '#FFFFFF', stroke: '#00000014', strokeWeight: 1, padding: 10, layout: 'vertical', gap: 6 }, [
            rect('Chip', 0, 0, 116, 42, { cornerRadius: 8, fill: { $var: v } }),
            txt('Name', lbl, { size: 12, weight: 600, fill: '#16171C' }),
          ]))),
        ]),
        frame('Dark Mode Palette', 720, 140, 640, 290, { cornerRadius: 18, fill: '#1A1C24', stroke: '#FFFFFF1A', strokeWeight: 1, layout: 'vertical', gap: 14, padding: 24 }, [
          txt('H', 'Dark Mode Tokens (Bound to Colors/Dark)', { size: 16, weight: 700, fill: '#F5F6FA' }),
          frame('Swatches', 0, 0, 592, 200, { fill: 'none', layout: 'horizontal', wrap: true, gap: 12 }, [
            ['Accent', 'Fill/Accent'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Yellow', 'Fill/Yellow'],
            ['Window', 'Surface/Window'], ['Sidebar', 'Surface/Sidebar'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary'],
          ].map(([lbl, v]) => frame(`SwD/${lbl}`, 0, 0, 136, 86, { cornerRadius: 12, fill: '#232632', stroke: '#FFFFFF18', strokeWeight: 1, padding: 10, layout: 'vertical', gap: 6 }, [
            rect('Chip', 0, 0, 116, 42, { cornerRadius: 8, fill: { $var: v } }),
            txt('Name', lbl, { size: 12, weight: 600, fill: '#F5F6FA' }),
          ]))),
        ]),
        frame('Liquid Glass Showcase', 48, 464, 1312, 300, {
          cornerRadius: 22,
          fills: [{ type: 'linearGradient', stops: ['#24344D', '#4B3A54', '#C48A62'], from: [0, 0], to: [1, 1] }],
          layout: 'horizontal', gap: 24, mainAlign: 'center', crossAlign: 'center', padding: 32,
        }, [
          ['Ultrathin Glass', '#FFFFFF38', '#FFFFFF66', '#FFFFFF'],
          ['Regular Light Glass', '#FFFFFFA6', '#FFFFFFCC', '#16171C'],
          ['Regular Dark Glass', '#1B1D269E', '#FFFFFF33', '#FFFFFF'],
          ['Thick Frosted Glass', '#F5F6FAD8', '#FFFFFFE0', '#16171C'],
        ].map(([lbl, bg, rim, fg]) => comp(`Material/${lbl}`, 0, 0, 290, 200, {
          cornerRadius: 24, cornerSmoothing: 0.6, fill: bg, stroke: rim, strokeWeight: 1,
          layout: 'vertical', mainAlign: 'spaceBetween', padding: 22,
          effects: [{ type: 'backgroundBlur', radius: 28 }, { type: 'dropShadow', color: '#00000038', offset: [0, 14], radius: 32, spread: 0 }],
        }, [
          txt('T', lbl, { size: 16, weight: 700, fill: fg }),
          txt('D', 'Backdrop blur + specular rim stroke', { size: 12.5, fill: fg }),
        ]))),
      ],
    },
  },

  // PAGE 2: Buttons & Toggles
  { command: 'page.add', params: { name: 'Buttons & Toggles' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Buttons & Toggles', x: 0, y: 0, width: 1360, height: 760, props: { fill: '#14161D' },
      children: [
        pageHeader('Buttons & Toggles', 'Editable macOS Push Buttons, Pill Buttons, Switches, Checkboxes, Radio Buttons & Disclosure controls.'),
        frame('Light Controls Board', 48, 140, 610, 560, { cornerRadius: 20, fill: '#F1F2F7', layout: 'vertical', gap: 24, padding: 28 }, [
          txt('H1', 'Push Buttons — Light', { size: 15, weight: 700, fill: '#16171C' }),
          frame('Row1', 0, 0, 554, 34, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center' }, [
            pushButton('Button/Primary', 0, 0, { style: 'Primary', label: 'Primary' }),
            pushButton('Button/Secondary', 0, 0, { style: 'Secondary', label: 'Secondary' }),
            pushButton('Button/Destructive', 0, 0, { style: 'Destructive', label: 'Delete' }),
            pushButton('Button/Disabled', 0, 0, { style: 'Primary', state: 'Disabled', label: 'Disabled' }),
          ]),
          txt('H2', 'Toggle Switches (Off · Accent · Green)', { size: 15, weight: 700, fill: '#16171C' }),
          frame('Row2', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [
            toggleSwitch('Switch/Off', 0, 0, 'Off'),
            toggleSwitch('Switch/Accent', 0, 0, 'On'),
            toggleSwitch('Switch/Green', 0, 0, 'Green'),
          ]),
          txt('H3', 'Checkboxes & Radio Buttons', { size: 15, weight: 700, fill: '#16171C' }),
          frame('Row3', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [
            checkbox('Checkbox/Off', 0, 0, 'Off'),
            checkbox('Checkbox/On', 0, 0, 'On'),
            checkbox('Checkbox/Mixed', 0, 0, 'Mixed'),
            radio('Radio/Off', 0, 0, false),
            radio('Radio/On', 0, 0, true),
          ]),
          txt('H4', 'Segmented Controls (2 · 3 · 5 segments)', { size: 15, weight: 700, fill: '#16171C' }),
          segmentedControl('Segmented/2', 0, 0, ['Settings', 'Statistics'], 0),
          segmentedControl('Segmented/5', 0, 0, ['Min', 'Less', 'Default', 'More', 'Max'], 2),
        ]),
        frame('Dark Controls Board', 692, 140, 610, 560, { cornerRadius: 20, fill: '#1E2028', stroke: '#FFFFFF1A', strokeWeight: 1, layout: 'vertical', gap: 24, padding: 28 }, [
          txt('H1', 'Push Buttons — Dark', { size: 15, weight: 700, fill: '#F5F6FA' }),
          frame('Row1', 0, 0, 554, 34, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center' }, [
            pushButton('ButtonD/Primary', 0, 0, { style: 'Primary', label: 'Primary' }),
            pushButton('ButtonD/Secondary', 0, 0, { style: 'Secondary', label: 'Secondary' }),
            pushButton('ButtonD/Destructive', 0, 0, { style: 'Destructive', label: 'Delete' }),
            pushButton('ButtonD/Disabled', 0, 0, { style: 'Primary', state: 'Disabled', label: 'Disabled' }),
          ]),
          txt('H2', 'Toggle Switches — Dark', { size: 15, weight: 700, fill: '#F5F6FA' }),
          frame('Row2', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [
            toggleSwitch('SwitchD/Off', 0, 0, 'Off'),
            toggleSwitch('SwitchD/Accent', 0, 0, 'On'),
            toggleSwitch('SwitchD/Green', 0, 0, 'Green'),
          ]),
          txt('H3', 'Checkboxes & Radio Buttons — Dark', { size: 15, weight: 700, fill: '#F5F6FA' }),
          frame('Row3', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [
            checkbox('CheckboxD/Off', 0, 0, 'Off'),
            checkbox('CheckboxD/On', 0, 0, 'On'),
            checkbox('CheckboxD/Mixed', 0, 0, 'Mixed'),
            radio('RadioD/Off', 0, 0, false),
            radio('RadioD/On', 0, 0, true),
          ]),
          txt('H4', 'Segmented Controls — Dark', { size: 15, weight: 700, fill: '#F5F6FA' }),
          segmentedControl('SegmentedD/2', 0, 0, ['Settings', 'Statistics'], 1),
          segmentedControl('SegmentedD/5', 0, 0, ['Min', 'Less', 'Default', 'More', 'Max'], 3),
        ]),
      ],
    },
  },

  // PAGE 3: Inputs, Sliders & Progress
  { command: 'page.add', params: { name: 'Inputs, Sliders & Progress' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Inputs, Sliders & Progress', x: 0, y: 0, width: 1360, height: 640, props: { fill: '#14161D' },
      children: [
        pageHeader('Inputs, Sliders & Progress Indicators', 'Text fields, Search fields, Pop-up buttons, Sliders, Steppers, and Progress bars.'),
        frame('Inputs Light', 48, 140, 610, 440, { cornerRadius: 20, fill: '#F1F2F7', layout: 'vertical', gap: 18, padding: 28 }, [
          txt('L1', 'Text Field · Focused Search · Pop-up Button', { size: 14, weight: 700, fill: '#16171C' }),
          comp('TextField/Default', 0, 0, 320, 32, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
            txt('Placeholder', 'Enter value…', { size: 13, fill: { $var: 'Label/Tertiary' } }),
          ]),
          comp('SearchField/Focused', 0, 0, 320, 32, { cornerRadius: 9, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Fill/Accent' }, strokeWeight: 2, layout: 'horizontal', gap: 8, crossAlign: 'center', padding: [0, 10, 0, 10] }, [
            txt('Icon', '⌕', { size: 15, fill: { $var: 'Label/Secondary' } }),
            txt('Query', 'Vehicle Motion Cues|', { size: 13, fill: { $var: 'Label/Primary' } }),
          ]),
          comp('PopupButton/Default', 0, 0, 220, 28, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
            txt('Value', 'Gray dots', { size: 13, weight: 500 }),
            txt('Chev', '⌄', { size: 13, weight: 700, fill: { $var: 'Fill/Accent' } }),
          ]),
          txt('L2', 'Slider & Progress Bar', { size: 14, weight: 700, fill: '#16171C' }),
          comp('Slider/Continuous', 0, 0, 320, 22, { fill: 'none' }, [
            rect('Track', 0, 9, 320, 4, { cornerRadius: 2, fill: '#16171C22' }),
            rect('Fill', 0, 9, 200, 4, { cornerRadius: 2, fill: { $var: 'Fill/Accent' } }),
            ellipse('Thumb', 190, 1, 20, 20, { fill: '#FFFFFF', stroke: '#00000022', strokeWeight: 1 }),
          ]),
          comp('ProgressBar/65', 0, 0, 320, 6, { cornerRadius: 3, fill: '#16171C1C', clip: true }, [
            rect('Fill', 0, 0, 208, 6, { cornerRadius: 3, fill: { $var: 'Fill/Accent' } }),
          ]),
        ]),
        frame('Inputs Dark', 692, 140, 610, 440, { cornerRadius: 20, fill: '#1E2028', stroke: '#FFFFFF1A', strokeWeight: 1, layout: 'vertical', gap: 18, padding: 28 }, [
          txt('L1', 'Dark Mode Inputs & Sliders', { size: 14, weight: 700, fill: '#F5F6FA' }),
          comp('TextFieldD/Default', 0, 0, 320, 32, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
            txt('Placeholder', 'Enter value…', { size: 13, fill: { $var: 'Label/Tertiary' } }),
          ]),
          comp('SearchFieldD/Focused', 0, 0, 320, 32, { cornerRadius: 9, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Fill/Accent' }, strokeWeight: 2, layout: 'horizontal', gap: 8, crossAlign: 'center', padding: [0, 10, 0, 10] }, [
            txt('Icon', '⌕', { size: 15, fill: { $var: 'Label/Secondary' } }),
            txt('Query', 'Automatic Cues|', { size: 13, fill: { $var: 'Label/Primary' } }),
          ]),
          comp('SliderD/Continuous', 0, 0, 320, 22, { fill: 'none' }, [
            rect('Track', 0, 9, 320, 4, { cornerRadius: 2, fill: '#FFFFFF28' }),
            rect('Fill', 0, 9, 224, 4, { cornerRadius: 2, fill: { $var: 'Fill/Accent' } }),
            ellipse('Thumb', 214, 1, 20, 20, { fill: '#FFFFFF' }),
          ]),
          comp('ProgressBarD/80', 0, 0, 320, 6, { cornerRadius: 3, fill: '#FFFFFF22', clip: true }, [
            rect('Fill', 0, 0, 256, 6, { cornerRadius: 3, fill: { $var: 'Fill/Green' } }),
          ]),
        ]),
      ],
    },
  },

  // PAGE 4: Menu Bar, Menus & Dock
  { command: 'page.add', params: { name: 'Menu Bar, Menus & Dock' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Menu Bar, Menus & Dock', x: 0, y: 0, width: 1380, height: 760, props: { fill: '#14161D' },
      children: [
        pageHeader('Menu Bar, Dropdown Menus & Frosted Dock', 'Light & Dark Menu Bars, Menu Dropdowns with checkmarks/shortcuts, and floating macOS Docks.'),
        menuBarComp('MenuBar/OverDark', 48, 142, true, 1280),
        menuBarComp('MenuBar/OverLight', 48, 186, false, 1280),
        comp('MenuDropdown/Light', 48, 246, 286, 226, {
          cornerRadius: 13, cornerSmoothing: 0.6, fill: '#FFFFFFE8', stroke: '#FFFFFFF0', strokeWeight: 1,
          layout: 'vertical', gap: 2, padding: 6,
          effects: [{ type: 'dropShadow', color: '#00000038', offset: [0, 14], radius: 32, spread: 0 }],
        }, [
          ['', 'Show Cues', '⌘⇧M', false, false],
          ['✓', 'Automatic Cues', '', true, false],
          ['---'],
          ['', 'Sensor: MacBook Accelerometer', '', false, true],
          ['---'],
          ['', 'Settings…', '⌘,', false, false],
          ['', 'Quit Nomas Motion', '⌘Q', false, false],
        ].map((row, idx) => row[0] === '---'
          ? rect(`Sep-${idx}`, 0, 0, 260, 1, { fill: '#16171C1C' })
          : frame(`Row-${idx}`, 0, 0, 274, 28, {
              cornerRadius: 7, fill: row[3] ? '#007AFF' : 'none',
              layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10],
            }, [
              txt('Lbl', `${row[0] ? row[0] + ' ' : '   '}${row[1]}`, { size: 13, weight: row[3] ? 600 : 400, fill: row[3] ? '#FFFFFF' : row[4] ? '#16171C80' : '#16171C' }),
              ...(row[2] ? [txt('Key', row[2], { size: 12, fill: row[3] ? '#FFFFFFCC' : '#16171C70' })] : []),
            ]))),
        comp('MenuDropdown/Dark', 366, 246, 286, 226, {
          cornerRadius: 13, cornerSmoothing: 0.6, fill: '#232632E8', stroke: '#FFFFFF28', strokeWeight: 1,
          layout: 'vertical', gap: 2, padding: 6,
          effects: [{ type: 'dropShadow', color: '#00000055', offset: [0, 14], radius: 32, spread: 0 }],
        }, [
          ['', 'Show Cues', '⌘⇧M', false, false],
          ['✓', 'Automatic Cues', '', true, false],
          ['---'],
          ['', 'Sensor: MacBook Accelerometer', '', false, true],
          ['---'],
          ['', 'Settings…', '⌘,', false, false],
          ['', 'Quit Nomas Motion', '⌘Q', false, false],
        ].map((row, idx) => row[0] === '---'
          ? rect(`SepD-${idx}`, 0, 0, 260, 1, { fill: '#FFFFFF22' })
          : frame(`RowD-${idx}`, 0, 0, 274, 28, {
              cornerRadius: 7, fill: row[3] ? '#0A84FF' : 'none',
              layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10],
            }, [
              txt('Lbl', `${row[0] ? row[0] + ' ' : '   '}${row[1]}`, { size: 13, weight: row[3] ? 600 : 400, fill: row[3] ? '#FFFFFF' : row[4] ? '#FFFFFF70' : '#F5F6FA' }),
              ...(row[2] ? [txt('Key', row[2], { size: 12, fill: row[3] ? '#FFFFFFCC' : '#FFFFFF66' })] : []),
            ]))),
        dockComp('Dock/Dark', 48, 520, true),
        dockComp('Dock/Light', 48, 608, false),
      ],
    },
  },

  // PAGE 5: Windows, Alerts & Notifications
  { command: 'page.add', params: { name: 'Windows, Alerts & Notifications' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Windows, Alerts & Notifications', x: 0, y: 0, width: 1520, height: 1080, props: { fill: '#14161D' },
      children: [
        pageHeader('Windows, Alerts & Notifications', 'Native macOS Light & Dark Windows, Terminal, System Alerts, and Top-Right Notification Banners.'),
        macWindowComp('Window/Settings-Light', 48, 140, 680, 420, {
          title: 'Accessibility — Motion',
          withSidebar: true,
          bodyChildren: [
            txt('H', 'Vehicle Motion Cues', { size: 18, weight: 700 }),
            frame('Card1', 0, 0, 450, 64, { cornerRadius: 12, fill: { $var: 'Surface/Card' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 16, 12, 16] }, [
              frame('Copy', 0, 0, 340, 38, { fill: 'none', layout: 'vertical', gap: 2 }, [
                txt('T', 'Show Vehicle Motion Cues', { size: 14, weight: 600 }),
                txt('S', 'Display animated dots along display edges.', { size: 12, fill: { $var: 'Label/Secondary' } }),
              ]),
              toggleSwitch('Sw', 0, 0, 'Green'),
            ]),
            frame('Card2', 0, 0, 450, 64, { cornerRadius: 12, fill: { $var: 'Surface/Card' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 16, 12, 16] }, [
              txt('T', 'Speed multiplier', { size: 14, weight: 600 }),
              segmentedControl('Seg', 0, 0, ['Less', 'Default', 'More'], 1),
            ]),
          ],
        }),
        comp('Window/Terminal-Dark', 764, 140, 700, 420, {
          cornerRadius: 14, cornerSmoothing: 0.6, fill: '#161820', stroke: '#FFFFFF24', strokeWeight: 1, clip: true,
        }, [
          frame('Titlebar', 0, 0, 700, 38, { fill: '#222530', stroke: '#FFFFFF18', strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [
            ...trafficLights(14, 13, true),
            txt('Title', 'nomas-motion — zsh — 88×24', { x: 240, y: 11, width: 220, size: 13, weight: 600, fill: '#E2E8F0', align: 'center' }),
          ]),
          frame('Body', 0, 38, 700, 382, { fill: 'none', layout: 'vertical', gap: 8, padding: 20 }, [
            txt('L1', '~/Code $ git clone https://github.com/jcllobet/nomas-motion.git', { family: MONO, size: 13, fill: '#5DF577' }),
            txt('L2', 'Cloning into nomas-motion... done.', { family: MONO, size: 13, fill: '#94A3B8' }),
            txt('L3', '~/Code/nomas-motion $ ./scripts/install-local-app.sh', { family: MONO, size: 13, fill: '#5DF577' }),
            txt('L4', '✓ Built Nomas Motion.app (Apple Silicon native)', { family: MONO, size: 13, fill: '#E2E8F0' }),
            txt('L5', '→ Running in menu bar. Automatic Cues ready.', { family: MONO, size: 13, fill: '#78A9FF' }),
          ]),
        ]),
        alertComp('Alert/SideBySide', 48, 600, false),
        alertComp('Alert/StackedDestructive', 356, 600, true),
        notifBannerComp('Notification/Light', 680, 600, { dark: false }),
        notifBannerComp('Notification/Dark', 680, 692, { dark: true }),
      ],
    },
  },

  // PAGE 6: Desktop Examples (Light & Dark 1280x720)
  { command: 'page.add', params: { name: 'Desktop Examples' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  {
    command: 'node.create',
    params: {
      type: 'section', name: 'Desktop Examples (1280×720)', x: 0, y: 0, width: 2700, height: 920, props: { fill: '#14161D' },
      children: [
        pageHeader('Full macOS 27 Desktop Templates (Light & Dark)', '1280×720 ready-to-customize desktop scenes built purely from native FigCraft layers.'),
        frame('Desktop/Dark-1280x720', 48, 140, 1280, 720, {
          cornerRadius: 14, cornerSmoothing: 0.6, clip: true,
          fills: [{ type: 'linearGradient', stops: ['#1A2438', '#29314A', '#47364A'], from: [0, 0], to: [1, 1] }],
        }, [
          menuBarComp('DesktopDark/MenuBar', 0, 0, true, 1280),
          macWindowComp('DesktopDark/Window', 120, 88, 760, 510, {
            title: 'Notes — Chapter 4 Reading Notes',
            withSidebar: true,
            bodyChildren: [
              txt('H', 'Reading comfortably on the move', { size: 22, weight: 700 }),
              txt('P1', 'Your inner ear feels every turn and stop while your document stays still. Subtle edge cues restore visual balance without covering your work.', { width: 520, size: 14, fill: { $var: 'Label/Secondary' } }),
            ],
          }),
          notifBannerComp('DesktopDark/Notif', 920, 42, { dark: true }),
          dockComp('DesktopDark/Dock', 428, 646, true),
        ]),
        frame('Desktop/Light-1280x720', 1368, 140, 1280, 720, {
          cornerRadius: 14, cornerSmoothing: 0.6, clip: true,
          fills: [{ type: 'linearGradient', stops: ['#DCE5F2', '#EAE6F0', '#F3E5DA'], from: [0, 0], to: [1, 1] }],
        }, [
          menuBarComp('DesktopLight/MenuBar', 0, 0, false, 1280),
          macWindowComp('DesktopLight/Window', 120, 88, 760, 510, {
            title: 'System Settings — Motion',
            withSidebar: true,
            bodyChildren: [
              txt('H', 'Vehicle Motion Cues', { size: 20, weight: 700 }),
              txt('P1', 'Built natively in FigCraft with live Light & Dark mode color variables.', { width: 520, size: 14, fill: { $var: 'Label/Secondary' } }),
              segmentedControl('DesktopLight/Seg', 0, 0, ['Min', 'Less', 'Default', 'More', 'Max'], 2),
            ],
          }),
          notifBannerComp('DesktopLight/Notif', 920, 42, { dark: false }),
          dockComp('DesktopLight/Dock', 428, 646, false),
        ]),
      ],
    },
  },
];

await buildFigcraftKit(outFile, cmds, {
  darkTargets: [[0, 2], [1, 2], [2, 2], [5, 1]],
  publishDescription: 'Nanoframes macOS 27 Liquid Glass UI Kit (clean-room native FigCraft)',
});
