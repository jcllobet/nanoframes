import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MONO, buildFigcraftKit, comp, ellipse, frame, pageHeader, rect, txt } from '../figcraft-dsl.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const outFile = resolve(process.argv[2] || join(HERE, 'macos-ui-kit.figcraft'));

const trafficLights = (x = 14, y = 13) => ['#FF5F57', '#FEBC2E', '#28C840'].map((c, i) =>
  ellipse(`light-${i}`, x + i * 20, y, 12, 12, { fill: c, stroke: '#00000024', strokeWeight: 0.5 }));

const pushButton = (name, { style = 'Primary', state = 'Default', label = style, w = 104 } = {}) => comp(name, 0, 0, w, 28, {
  cornerRadius: 7, cornerSmoothing: 0.6,
  fill: style === 'Primary' ? { $var: 'Fill/Accent' } : style === 'Destructive' ? { $var: 'Fill/Red' } : { $var: 'Surface/Control' },
  stroke: style === 'Secondary' ? { $var: 'Stroke/Separator' } : 'none', strokeWeight: style === 'Secondary' ? 1 : 0,
  opacity: state === 'Disabled' ? 0.42 : 1, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center', padding: [4, 14, 4, 14],
}, [txt('Label', label, { size: 13, weight: style === 'Primary' ? 600 : 500, fill: style === 'Secondary' ? { $var: 'Label/Primary' } : '#FFFFFF' })]);

const toggleSwitch = (name, state = 'Off') => comp(name, 0, 0, 38, 22, {
  cornerRadius: 11, fill: state === 'On' ? { $var: 'Fill/Accent' } : state === 'Green' ? { $var: 'Fill/Green' } : '#8E8E9348',
}, [ellipse('Knob', state === 'Off' ? 2 : 18, 2, 18, 18, { fill: '#FFFFFF' })]);

const checkbox = (name, state = 'Off') => comp(name, 0, 0, 18, 18, {
  cornerRadius: 5, cornerSmoothing: 0.6,
  fill: state !== 'Off' ? { $var: 'Fill/Accent' } : { $var: 'Surface/Control' },
  stroke: state !== 'Off' ? 'none' : { $var: 'Stroke/Separator' }, strokeWeight: 1,
  layout: 'horizontal', mainAlign: 'center', crossAlign: 'center',
}, state !== 'Off' ? [txt('Mark', state === 'Mixed' ? '−' : '✓', { size: 12, weight: 700, fill: '#FFFFFF' })] : []);

const radio = (name, on = false) => comp(name, 0, 0, 18, 18, {
  cornerRadius: 9, fill: on ? { $var: 'Fill/Accent' } : { $var: 'Surface/Control' }, stroke: on ? 'none' : { $var: 'Stroke/Separator' }, strokeWeight: 1,
}, on ? [ellipse('Dot', 5.5, 5.5, 7, 7, { fill: '#FFFFFF' })] : []);

const segmentedControl = (name, labels, activeIdx = 0) => comp(name, 0, 0, labels.length * 68 + 6, 28, {
  cornerRadius: 8, cornerSmoothing: 0.6, fill: '#16171C18', layout: 'horizontal', gap: 2, padding: 3, crossAlign: 'center',
}, labels.map((lbl, i) => frame(`seg-${i}`, 0, 0, 68, 22, {
  cornerRadius: 6, fill: i === activeIdx ? { $var: 'Surface/Control' } : 'none', layout: 'horizontal', mainAlign: 'center', crossAlign: 'center',
}, [txt('Label', lbl, { size: 12, weight: i === activeIdx ? 600 : 500, fill: i === activeIdx ? { $var: 'Label/Primary' } : { $var: 'Label/Secondary' } })])));

const paletteBoard = (x, dark) => frame(dark ? 'Dark Mode Palette' : 'Light Mode Palette', x, 140, 640, 290, {
  cornerRadius: 18, fill: dark ? '#1A1C24' : '#ECEEF4', stroke: dark ? '#FFFFFF1A' : 'none', strokeWeight: dark ? 1 : 0, layout: 'vertical', gap: 14, padding: 24,
}, [
  txt('H', dark ? 'Dark Mode Tokens (Colors/Dark)' : 'Light Mode Tokens', { size: 16, weight: 700, fill: dark ? '#F5F6FA' : '#16171C' }),
  frame('Swatches', 0, 0, 592, 200, { fill: 'none', layout: 'horizontal', wrap: true, gap: 12 }, [
    ['Accent', 'Fill/Accent'], ['Green', 'Fill/Green'], ['Red', 'Fill/Red'], ['Yellow', 'Fill/Yellow'],
    ['Window', 'Surface/Window'], ['Sidebar', 'Surface/Sidebar'], ['Card', 'Surface/Card'], ['Label', 'Label/Primary'],
  ].map(([lbl, v]) => frame(`Sw/${dark ? 'D' : 'L'}/${lbl}`, 0, 0, 136, 86, {
    cornerRadius: 12, fill: dark ? '#232632' : '#FFFFFF', stroke: dark ? '#FFFFFF18' : '#00000014', strokeWeight: 1, padding: 10, layout: 'vertical', gap: 6,
  }, [rect('Chip', 0, 0, 116, 42, { cornerRadius: 8, fill: { $var: v } }), txt('Name', lbl, { size: 12, weight: 600, fill: dark ? '#F5F6FA' : '#16171C' })]))),
]);

const controlsBoard = (x, dark) => {
  const p = dark ? 'D' : '', fg = dark ? '#F5F6FA' : '#16171C';
  return frame(dark ? 'Dark Controls Board' : 'Light Controls Board', x, 140, 610, 560, {
    cornerRadius: 20, fill: dark ? '#1E2028' : '#F1F2F7', stroke: dark ? '#FFFFFF1A' : 'none', strokeWeight: dark ? 1 : 0, layout: 'vertical', gap: 24, padding: 28,
  }, [
    txt('H1', `Push Buttons — ${dark ? 'Dark' : 'Light'}`, { size: 15, weight: 700, fill: fg }),
    frame('R1', 0, 0, 554, 34, { fill: 'none', layout: 'horizontal', gap: 12, crossAlign: 'center' }, [
      pushButton(`Button${p}/Primary`, { style: 'Primary' }),
      pushButton(`Button${p}/Secondary`, { style: 'Secondary' }),
      pushButton(`Button${p}/Destructive`, { style: 'Destructive', label: 'Delete' }),
      pushButton(`Button${p}/Disabled`, { style: 'Primary', state: 'Disabled', label: 'Disabled' }),
    ]),
    txt('H2', 'Toggle Switches (Off · Accent · Green)', { size: 15, weight: 700, fill: fg }),
    frame('R2', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [toggleSwitch(`Switch${p}/Off`, 'Off'), toggleSwitch(`Switch${p}/Accent`, 'On'), toggleSwitch(`Switch${p}/Green`, 'Green')]),
    txt('H3', 'Checkboxes & Radio Buttons', { size: 15, weight: 700, fill: fg }),
    frame('R3', 0, 0, 554, 32, { fill: 'none', layout: 'horizontal', gap: 18, crossAlign: 'center' }, [checkbox(`Checkbox${p}/Off`, 'Off'), checkbox(`Checkbox${p}/On`, 'On'), checkbox(`Checkbox${p}/Mixed`, 'Mixed'), radio(`Radio${p}/Off`, false), radio(`Radio${p}/On`, true)]),
    txt('H4', 'Segmented Controls', { size: 15, weight: 700, fill: fg }),
    segmentedControl(`Segmented${p}/2`, ['Settings', 'Statistics'], dark ? 1 : 0),
    segmentedControl(`Segmented${p}/5`, ['Min', 'Less', 'Default', 'More', 'Max'], dark ? 3 : 2),
  ]);
};

const inputsBoard = (x, dark) => {
  const p = dark ? 'D' : '', fg = dark ? '#F5F6FA' : '#16171C';
  return frame(dark ? 'Inputs Dark' : 'Inputs Light', x, 140, 610, 440, {
    cornerRadius: 20, fill: dark ? '#1E2028' : '#F1F2F7', stroke: dark ? '#FFFFFF1A' : 'none', strokeWeight: dark ? 1 : 0, layout: 'vertical', gap: 18, padding: 28,
  }, [
    txt('L1', `${dark ? 'Dark' : 'Light'} Inputs, Pop-up & Sliders`, { size: 14, weight: 700, fill: fg }),
    comp(`TextField${p}/Default`, 0, 0, 320, 32, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('Ph', 'Enter value…', { size: 13, fill: { $var: 'Label/Tertiary' } })]),
    comp(`SearchField${p}/Focused`, 0, 0, 320, 32, { cornerRadius: 9, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Fill/Accent' }, strokeWeight: 2, layout: 'horizontal', gap: 8, crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('I', '⌕', { size: 15, fill: { $var: 'Label/Secondary' } }), txt('Q', dark ? 'Automatic Cues|' : 'Vehicle Motion Cues|', { size: 13 })]),
    comp(`PopupButton${p}/Default`, 0, 0, 220, 28, { cornerRadius: 7, fill: { $var: 'Surface/Control' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('V', 'Gray dots', { size: 13, weight: 500 }), txt('C', '⌄', { size: 13, weight: 700, fill: { $var: 'Fill/Accent' } })]),
    comp(`Slider${p}/Continuous`, 0, 0, 320, 22, { fill: 'none' }, [rect('T', 0, 9, 320, 4, { cornerRadius: 2, fill: dark ? '#FFFFFF28' : '#16171C22' }), rect('F', 0, 9, 210, 4, { cornerRadius: 2, fill: { $var: 'Fill/Accent' } }), ellipse('K', 200, 1, 20, 20, { fill: '#FFFFFF', stroke: '#00000022', strokeWeight: 1 })]),
    comp(`ProgressBar${p}`, 0, 0, 320, 6, { cornerRadius: 3, fill: dark ? '#FFFFFF22' : '#16171C1C', clip: true }, [rect('F', 0, 0, dark ? 256 : 208, 6, { cornerRadius: 3, fill: { $var: dark ? 'Fill/Green' : 'Fill/Accent' } })]),
  ]);
};

const menuBarComp = (name, x, y, dark = true, w = 1280) => comp(name, x, y, w, 28, {
  fill: dark ? '#181A2299' : '#FFFFFFAA', stroke: dark ? '#FFFFFF22' : '#00000014', strokeBottomWeight: 1, strokeSides: [false, false, true, false],
  layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 16, 0, 16],
}, [
  frame('Left', 0, 0, 420, 22, { fill: 'none', layout: 'horizontal', gap: 16, crossAlign: 'center' }, [
    txt('Apple', '', { size: 14, weight: 700, fill: dark ? '#FFFFFF' : '#16171C' }),
    txt('App', 'Finder', { size: 13, weight: 700, fill: dark ? '#FFFFFF' : '#16171C' }),
    ...['File', 'Edit', 'View', 'Go', 'Window', 'Help'].map(m => txt(m, m, { size: 13, weight: 500, fill: dark ? '#FFFFFF' : '#16171C' })),
  ]),
  txt('Right', 'Wi-Fi    Fri Dec 4  9:41 AM', { size: 12.5, weight: 500, fill: dark ? '#FFFFFF' : '#16171C' }),
]);

const dropdownComp = (x, dark) => comp(`MenuDropdown/${dark ? 'Dark' : 'Light'}`, x, 246, 286, 226, {
  cornerRadius: 13, cornerSmoothing: 0.6, fill: dark ? '#232632E8' : '#FFFFFFE8', stroke: dark ? '#FFFFFF28' : '#FFFFFFF0', strokeWeight: 1,
  layout: 'vertical', gap: 2, padding: 6, effects: [{ type: 'dropShadow', color: '#00000045', offset: [0, 14], radius: 32, spread: 0 }],
}, [
  ['', 'Show Cues', '⌘⇧M', false, false], ['✓', 'Automatic Cues', '', true, false], ['---'],
  ['', 'Sensor: MacBook Accelerometer', '', false, true], ['---'],
  ['', 'Settings…', '⌘,', false, false], ['', 'Quit Nomas Motion', '⌘Q', false, false],
].map((row, i) => row[0] === '---'
  ? rect(`Sep-${i}`, 0, 0, 260, 1, { fill: dark ? '#FFFFFF22' : '#16171C1C' })
  : frame(`Row-${i}`, 0, 0, 274, 28, { cornerRadius: 7, fill: row[3] ? (dark ? '#0A84FF' : '#007AFF') : 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [0, 10, 0, 10] }, [
      txt('L', `${row[0] ? row[0] + ' ' : '   '}${row[1]}`, { size: 13, weight: row[3] ? 600 : 400, fill: row[3] ? '#FFFFFF' : row[4] ? (dark ? '#FFFFFF70' : '#16171C80') : (dark ? '#F5F6FA' : '#16171C') }),
      ...(row[2] ? [txt('K', row[2], { size: 12, fill: row[3] ? '#FFFFFFCC' : (dark ? '#FFFFFF66' : '#16171C70') })] : []),
    ])));

const dockComp = (name, x, y, dark = true) => comp(name, x, y, 424, 62, {
  cornerRadius: 20, cornerSmoothing: 0.6, fill: dark ? '#1E202888' : '#FFFFFF66', stroke: dark ? '#FFFFFF2E' : '#FFFFFF88', strokeWeight: 1,
  layout: 'horizontal', gap: 10, mainAlign: 'center', crossAlign: 'center', padding: [6, 12, 6, 12],
}, [['Finder', '#2196F3', 'F', true], ['Safari', '#007AFF', 'S', false], ['Messages', '#28CD41', 'M', true], ['Mail', '#0A84FF', 'E', false], ['Notes', '#F5B82E', 'N', true], ['Terminal', '#1E2028', '>_', false], ['Settings', '#8E8E93', '⚙', false]]
  .map(([lbl, bg, sym, on]) => frame(`Dock/${lbl}`, 0, 0, 46, 50, { fill: 'none', layout: 'vertical', gap: 3, mainAlign: 'center', crossAlign: 'center' }, [
    frame('I', 0, 0, 42, 42, { cornerRadius: 11, cornerSmoothing: 0.6, fill: bg, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('G', sym, { size: sym.length > 1 ? 14 : 18, weight: 700, fill: '#FFFFFF' })]),
    ellipse('D', 0, 0, 4, 4, { fill: on ? (dark ? '#FFFFFFDD' : '#16171CAA') : 'none' }),
  ])));

const macWindowComp = (name, x, y, w, h, { title = 'Window', bodyChildren = [] } = {}) => comp(name, x, y, w, h, {
  cornerRadius: 14, cornerSmoothing: 0.6, fill: { $var: 'Surface/Window' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, clip: true,
}, [
  frame('Titlebar', 0, 0, w, 38, { fill: { $var: 'Surface/Sidebar' }, stroke: { $var: 'Stroke/Separator' }, strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [
    ...trafficLights(), txt('WindowTitle', title, { x: Math.round(w / 2 - 170), y: 11, width: 340, size: 13, weight: 600, align: 'center' }),
  ]),
  frame('Sidebar', 0, 38, 186, h - 38, { fill: { $var: 'Surface/Sidebar' }, stroke: { $var: 'Stroke/Separator' }, strokeRightWeight: 1, strokeSides: [false, true, false, false], layout: 'vertical', gap: 4, padding: [14, 10, 14, 10] }, [
    txt('G', 'Favorites', { size: 11, weight: 700, fill: { $var: 'Label/Tertiary' } }),
    frame('Active', 0, 0, 166, 30, { cornerRadius: 7, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('L', 'Overview', { size: 13, weight: 600, fill: '#FFFFFF' })]),
    ...['Displays', 'Accessibility', 'Control Center', 'Login Items'].map(lbl => frame(`I-${lbl}`, 0, 0, 166, 28, { fill: 'none', layout: 'horizontal', crossAlign: 'center', padding: [0, 10, 0, 10] }, [txt('L', lbl, { size: 13, fill: { $var: 'Label/Secondary' } })])),
  ]),
  frame('Content', 186, 38, w - 186, h - 38, { fill: 'none', layout: 'vertical', gap: 14, padding: 22 }, bodyChildren),
]);

const notifBannerComp = (name, x, y, dark = false) => comp(name, x, y, 344, 72, {
  cornerRadius: 18, cornerSmoothing: 0.6, fill: dark ? '#1E2028D8' : '#FFFFFFCC', stroke: dark ? '#FFFFFF2B' : '#FFFFFFD0', strokeWeight: 1,
  layout: 'horizontal', gap: 12, crossAlign: 'center', padding: [12, 14, 12, 14],
}, [
  frame('Icon', 0, 0, 38, 38, { cornerRadius: 10, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('S', '●', { size: 16, weight: 700, fill: '#FFFFFF' })]),
  frame('Text', 0, 0, 260, 44, { fill: 'none', layout: 'vertical', gap: 2 }, [
    frame('Top', 0, 0, 260, 18, { fill: 'none', layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center' }, [
      txt('T', 'Nomas Motion', { size: 13.5, weight: 600, fill: dark ? '#FFFFFF' : '#16171C' }),
      txt('Tm', 'now', { size: 11.5, fill: dark ? '#FFFFFF88' : '#16171C77' }),
    ]),
    txt('B', 'Automatic cues active — 48 side-rail dots.', { width: 260, size: 12.5, fill: dark ? '#FFFFFFCC' : '#16171CAA' }),
  ]),
]);

const alertComp = (name, x, y, stacked = false) => comp(name, x, y, 276, stacked ? 256 : 196, {
  cornerRadius: 20, cornerSmoothing: 0.6, fill: { $var: 'Surface/Window' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1,
  layout: 'vertical', gap: 12, crossAlign: 'center', padding: [20, 18, 16, 18],
}, [
  frame('Badge', 0, 0, 44, 44, { cornerRadius: 12, fill: { $var: 'Fill/Accent' }, layout: 'horizontal', mainAlign: 'center', crossAlign: 'center' }, [txt('S', '!', { size: 22, weight: 700, fill: '#FFFFFF' })]),
  txt('T', 'Save changes to document?', { width: 240, size: 15, weight: 700, align: 'center' }),
  txt('M', 'Your changes will be lost if you close without saving.', { width: 240, size: 12.5, fill: { $var: 'Label/Secondary' }, align: 'center' }),
  stacked
    ? frame('A', 0, 0, 240, 96, { fill: 'none', layout: 'vertical', gap: 6 }, [pushButton('Save', { w: 240, label: 'Save' }), pushButton('Del', { style: 'Destructive', w: 240, label: 'Delete Draft' }), pushButton('Can', { style: 'Secondary', w: 240, label: 'Cancel' })])
    : frame('A', 0, 0, 240, 28, { fill: 'none', layout: 'horizontal', gap: 8 }, [pushButton('Can', { style: 'Secondary', w: 116, label: 'Cancel' }), pushButton('Save', { w: 116, label: 'Save' })]),
]);

const cmds = [
  { command: 'variable.createCollection', params: { name: 'Colors', modes: ['Light', 'Dark'] } },
  ...[
    ['Label/Primary', '#16171C', '#F5F6FA'], ['Label/Secondary', '#16171CA6', '#F5F6FAA6'], ['Label/Tertiary', '#16171C5C', '#F5F6FA5C'],
    ['Surface/Window', '#FBFBFEEB', '#1E2028EB'], ['Surface/Sidebar', '#F2F3F8E0', '#252834E0'], ['Surface/Card', '#FFFFFF', '#2A2D39'],
    ['Surface/Control', '#FFFFFF', '#343846'], ['Surface/Glass', '#FFFFFFA8', '#1E2028A8'], ['Fill/Accent', '#007AFF', '#0A84FF'],
    ['Fill/Green', '#28CD41', '#30D158'], ['Fill/Red', '#FF3B30', '#FF453A'], ['Fill/Yellow', '#FFCC00', '#FFD60A'],
    ['Stroke/Separator', '#16171C1F', '#FFFFFF22'], ['Stroke/GlassRim', '#FFFFFFB8', '#FFFFFF36'],
  ].map(([name, Light, Dark]) => ({ command: 'variable.create', params: { collection: 'Colors', name, type: 'color', values: { Light, Dark } } })),

  { command: 'page.rename', params: { name: 'Colors & Materials' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  { command: 'node.create', params: { type: 'section', name: 'Colors & Liquid Glass Materials', x: 0, y: 0, width: 1420, height: 820, props: { fill: '#14161D' }, children: [
    pageHeader('macOS 27 — Colors & Liquid Glass Materials', 'Native FigCraft variable collection (Light & Dark modes) + Liquid Glass tiers.'),
    paletteBoard(48, false), paletteBoard(720, true),
    frame('Liquid Glass Showcase', 48, 464, 1312, 300, {
      cornerRadius: 22, fills: [{ type: 'linearGradient', stops: ['#24344D', '#4B3A54', '#C48A62'], from: [0, 0], to: [1, 1] }],
      layout: 'horizontal', gap: 24, mainAlign: 'center', crossAlign: 'center', padding: 32,
    }, [['Ultrathin Glass', '#FFFFFF38', '#FFFFFF66', '#FFFFFF'], ['Regular Light Glass', '#FFFFFFA6', '#FFFFFFCC', '#16171C'], ['Regular Dark Glass', '#1B1D269E', '#FFFFFF33', '#FFFFFF'], ['Thick Frosted Glass', '#F5F6FAD8', '#FFFFFFE0', '#16171C']]
      .map(([lbl, bg, rim, fg]) => comp(`Material/${lbl}`, 0, 0, 290, 200, {
        cornerRadius: 24, cornerSmoothing: 0.6, fill: bg, stroke: rim, strokeWeight: 1, layout: 'vertical', mainAlign: 'spaceBetween', padding: 22,
        effects: [{ type: 'backgroundBlur', radius: 28 }, { type: 'dropShadow', color: '#00000038', offset: [0, 14], radius: 32, spread: 0 }],
      }, [txt('T', lbl, { size: 16, weight: 700, fill: fg }), txt('D', 'Backdrop blur + specular rim stroke', { size: 12.5, fill: fg })]))),
  ] } },

  { command: 'page.add', params: { name: 'Buttons & Toggles' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  { command: 'node.create', params: { type: 'section', name: 'Buttons & Toggles', x: 0, y: 0, width: 1360, height: 760, props: { fill: '#14161D' }, children: [
    pageHeader('Buttons & Toggles', 'Editable macOS Push Buttons, Switches, Checkboxes, Radio Buttons & Segmented Controls.'),
    controlsBoard(48, false), controlsBoard(692, true),
  ] } },

  { command: 'page.add', params: { name: 'Inputs, Sliders & Progress' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  { command: 'node.create', params: { type: 'section', name: 'Inputs, Sliders & Progress', x: 0, y: 0, width: 1360, height: 640, props: { fill: '#14161D' }, children: [
    pageHeader('Inputs, Sliders & Progress Indicators', 'Text fields, Search fields, Pop-up buttons, Sliders, and Progress bars.'),
    inputsBoard(48, false), inputsBoard(692, true),
  ] } },

  { command: 'page.add', params: { name: 'Menu Bar, Menus & Dock' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  { command: 'node.create', params: { type: 'section', name: 'Menu Bar, Menus & Dock', x: 0, y: 0, width: 1380, height: 760, props: { fill: '#14161D' }, children: [
    pageHeader('Menu Bar, Dropdown Menus & Frosted Dock', 'Light & Dark Menu Bars, Dropdown Menus, and floating macOS Docks.'),
    menuBarComp('MenuBar/OverDark', 48, 142, true), menuBarComp('MenuBar/OverLight', 48, 186, false),
    dropdownComp(48, false), dropdownComp(366, true),
    dockComp('Dock/Dark', 48, 520, true), dockComp('Dock/Light', 48, 608, false),
  ] } },

  { command: 'page.add', params: { name: 'Windows, Alerts & Notifications' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  { command: 'node.create', params: { type: 'section', name: 'Windows, Alerts & Notifications', x: 0, y: 0, width: 1520, height: 1080, props: { fill: '#14161D' }, children: [
    pageHeader('Windows, Alerts & Notifications', 'Native macOS Windows, Terminal, System Alerts, and Notification Banners.'),
    macWindowComp('Window/Settings-Light', 48, 140, 680, 420, { title: 'Accessibility — Motion', bodyChildren: [
      txt('H', 'Vehicle Motion Cues', { size: 18, weight: 700 }),
      frame('C1', 0, 0, 450, 64, { cornerRadius: 12, fill: { $var: 'Surface/Card' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 16, 12, 16] }, [txt('T', 'Show Vehicle Motion Cues', { size: 14, weight: 600 }), toggleSwitch('Sw', 'Green')]),
      frame('C2', 0, 0, 450, 64, { cornerRadius: 12, fill: { $var: 'Surface/Card' }, stroke: { $var: 'Stroke/Separator' }, strokeWeight: 1, layout: 'horizontal', mainAlign: 'spaceBetween', crossAlign: 'center', padding: [12, 16, 12, 16] }, [txt('T', 'Speed multiplier', { size: 14, weight: 600 }), segmentedControl('Seg', ['Less', 'Default', 'More'], 1)]),
    ] }),
    comp('Window/Terminal-Dark', 764, 140, 700, 420, { cornerRadius: 14, cornerSmoothing: 0.6, fill: '#161820', stroke: '#FFFFFF24', strokeWeight: 1, clip: true }, [
      frame('Titlebar', 0, 0, 700, 38, { fill: '#222530', stroke: '#FFFFFF18', strokeBottomWeight: 1, strokeSides: [false, false, true, false] }, [...trafficLights(), txt('T', 'nomas-motion — zsh — 88×24', { x: 240, y: 11, width: 220, size: 13, weight: 600, fill: '#E2E8F0', align: 'center' })]),
      frame('Body', 0, 38, 700, 382, { fill: 'none', layout: 'vertical', gap: 8, padding: 20 }, [
        txt('L1', '~/Code $ git clone https://github.com/jcllobet/nomas-motion.git', { family: MONO, size: 13, fill: '#5DF577' }),
        txt('L2', '✓ Built Nomas Motion.app (Apple Silicon native)', { family: MONO, size: 13, fill: '#E2E8F0' }),
        txt('L3', '→ Running in menu bar. Automatic Cues ready.', { family: MONO, size: 13, fill: '#78A9FF' }),
      ]),
    ]),
    alertComp('Alert/SideBySide', 48, 600, false), alertComp('Alert/StackedDestructive', 356, 600, true),
    notifBannerComp('Notification/Light', 680, 600, false), notifBannerComp('Notification/Dark', 680, 692, true),
  ] } },

  { command: 'page.add', params: { name: 'Desktop Examples' } },
  { command: 'page.setBackground', params: { color: '#14161D' } },
  { command: 'node.create', params: { type: 'section', name: 'Desktop Examples (1280×720)', x: 0, y: 0, width: 2700, height: 920, props: { fill: '#14161D' }, children: [
    pageHeader('Full macOS 27 Desktop Templates (Light & Dark)', '1280×720 desktop scenes built purely from native FigCraft layers.'),
    frame('Desktop/Dark-1280x720', 48, 140, 1280, 720, { cornerRadius: 14, cornerSmoothing: 0.6, clip: true, fills: [{ type: 'linearGradient', stops: ['#1A2438', '#29314A', '#47364A'], from: [0, 0], to: [1, 1] }] }, [
      menuBarComp('DD/MB', 0, 0, true), macWindowComp('DD/Win', 120, 88, 760, 510, { title: 'Notes — Chapter 4 Reading Notes', bodyChildren: [txt('H', 'Reading comfortably on the move', { size: 22, weight: 700 }), txt('P', 'Subtle edge cues restore visual balance without covering your work.', { width: 520, size: 14, fill: { $var: 'Label/Secondary' } })] }),
      notifBannerComp('DD/Notif', 920, 42, true), dockComp('DD/Dock', 428, 646, true),
    ]),
    frame('Desktop/Light-1280x720', 1368, 140, 1280, 720, { cornerRadius: 14, cornerSmoothing: 0.6, clip: true, fills: [{ type: 'linearGradient', stops: ['#DCE5F2', '#EAE6F0', '#F3E5DA'], from: [0, 0], to: [1, 1] }] }, [
      menuBarComp('DL/MB', 0, 0, false), macWindowComp('DL/Win', 120, 88, 760, 510, { title: 'System Settings — Motion', bodyChildren: [txt('H', 'Vehicle Motion Cues', { size: 20, weight: 700 }), segmentedControl('DL/Seg', ['Min', 'Less', 'Default', 'More', 'Max'], 2)] }),
      notifBannerComp('DL/Notif', 920, 42, false), dockComp('DL/Dock', 428, 646, false),
    ]),
  ] } },
];

await buildFigcraftKit(outFile, cmds, {
  darkTargets: [[0, 2], [1, 2], [2, 2], [5, 1]],
  publishDescription: 'Nanoframes macOS 27 Liquid Glass UI Kit (clean-room native FigCraft)',
});
