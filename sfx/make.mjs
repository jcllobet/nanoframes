import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MANIFEST_PATH, SFX_DIR, masterWav } from '../workflow/sfx.mjs';

const MODEL = 'eleven_text_to_sound_v3';
const DRY = 'Isolated clean studio UI sound effect, dry, crisp, zero background noise, no music, no speech.';
const FOLEY = 'Isolated close-mic studio foley sound effect, crisp and realistic, zero room noise, no music, no speech.';
const CINEMA = 'Clean modern studio sound design effect, polished and punchy, zero background noise, no music, no speech.';

const SPECS = [
  ['imessage-sent', 'iPhone', 'Upward airy pop-swoosh for sending a text or chat message.', 0.7, 0.65, false, `Modern smartphone sent message sound, quick upward airy swoosh ending in a soft bright bubble pop, sleek iOS style. ${DRY}`],
  ['imessage-received', 'iPhone', 'Warm rounded incoming bubble pop for a received message.', 0.7, 0.65, false, `Modern smartphone incoming text message sound, single warm rounded glassy bubble bloop pop, friendly and subtle iOS style. ${DRY}`],
  ['iphone-notification', 'iPhone', 'Iconic three-note ascending glass-marimba smartphone alert.', 1.3, 0.6, false, `Crisp modern smartphone notification alert, three short ascending bright glass marimba notes, clean and iconic iOS style. ${DRY}`],
  ['iphone-tap', 'iPhone', 'Soft tactile finger tap on smooth smartphone glass.', 0.5, 0.7, true, `Single gentle fingertip tap on smooth smartphone glass screen, soft tactile muted touch sound. ${FOLEY}`],
  ['ios-pop', 'iPhone', 'Velvety muted iOS haptic pop for list items, rows, or chips appearing.', 0.5, 0.8, true, `One single tiny ultra-short soft organic water droplet pop, 60 milliseconds dry muted warm rounded Apple iOS UI blip, instant clean decay, zero reverb, zero tail. ${DRY}`],
  ['iphone-key-tap', 'iPhone', 'Single crisp iOS touchscreen keyboard tap.', 0.5, 0.7, true, `Single crisp soft smartphone touchscreen keyboard tap click, tiny muted wooden-plastic micro-click like typing on an iPhone. ${DRY}`],
  ['iphone-typing', 'iPhone', 'Short burst of quick smartphone touchscreen typing.', 1.5, 0.6, false, `Short rapid burst of smartphone touchscreen keyboard taps, crisp soft iOS typing clicks at natural texting rhythm for about one and a half seconds. ${DRY}`],
  ['iphone-lock', 'iPhone', 'Crisp smartphone screen lock click-latch.', 0.5, 0.7, true, `Single crisp smartphone screen lock sound, tight precise miniature mechanical latch click snap like locking an iPhone. ${DRY}`],
  ['iphone-unlock', 'iPhone', 'Subtle upward click-release for unlocking a phone or app.', 0.6, 0.65, true, `Subtle smartphone unlock sound, soft crisp micro-click with a tiny bright upward glass release. ${DRY}`],
  ['faceid-success', 'iPhone', 'Silky rising two-note biometric authentication chime.', 0.8, 0.65, false, `Modern biometric face unlock confirmation chime, silky fast rising two-note crystalline glass tone, subtle and reassuring. ${DRY}`],
  ['pay-success', 'iPhone', 'Bright double-ding contactless payment confirmation.', 1.1, 0.65, false, `Iconic contactless mobile payment success chime, two pure bright ascending crystalline glass bell dings, crisp Apple Pay style confirmation. ${DRY}`],
  ['pull-refresh', 'iPhone', 'Elastic bubble pop-release for pull-to-refresh snapping back.', 0.6, 0.65, true, `Mobile app pull-to-refresh snap sound, subtle elastic stretch releasing into a light crisp water-drop pop. ${DRY}`],
  ['picker-tick', 'iPhone', 'Ultra-short haptic scroll wheel tick for dials and pickers.', 0.5, 0.75, true, `One single crisp tiny watch-crown notch snap, ultra-short 15 millisecond dry precision micro-click, solitary transient. ${DRY}`],
  ['switch-on', 'iPhone', 'Tactile UI toggle switch flicking ON.', 0.5, 0.65, true, `Clean modern UI toggle switch turning ON, crisp soft mechanical click with a tiny upward pitch pop. ${DRY}`],
  ['switch-off', 'iPhone', 'Tactile UI toggle switch flicking OFF.', 0.5, 0.65, true, `Clean modern UI toggle switch turning OFF, crisp soft mechanical click with a tiny downward muted drop. ${DRY}`],
  ['mac-click', 'Mac', 'Crisp MacBook trackpad or mouse single click.', 0.5, 0.75, true, `ONLY ONE single crisp Apple MacBook trackpad click right at the start followed immediately by silence, tight dry tactile click. ${FOLEY}`],
  ['mac-double-click', 'Mac', 'Fast crisp desktop mouse double-click.', 0.5, 0.75, false, `EXACTLY two crisp desktop mouse button clicks in quick succession (click-click) then total silence, clean close-mic studio recording. ${FOLEY}`],
  ['mac-hover', 'Mac', 'Ultra-subtle UI hover or menu-item focus micro-tick.', 0.5, 0.75, true, `One single ultra-short soft muted fingertip tap on matte plastic, tiny 25 millisecond minimal tactile pip, solitary transient. ${DRY}`],
  ['window-open', 'Mac', 'Smooth airy upward zoom-pop as an app or window opens.', 0.7, 0.6, false, `Modern desktop app window opening sound, smooth quick airy upward whoosh-pop with a subtle warm glassy bloom. ${DRY}`],
  ['window-hide', 'Mac', 'Soft downward swoop for minimizing or hiding an app window.', 0.7, 0.6, false, `Modern desktop window minimizing and hiding into the dock, soft quick downward airy swoop-suck, sleek and understated macOS style. ${DRY}`],
  ['window-close', 'Mac', 'Muted snap-dismiss for closing a window, tab, or modal.', 0.5, 0.65, true, `Clean desktop window or modal dismissing sound, single short muted soft downward snap-thump, subtle UI close. ${DRY}`],
  ['app-switch', 'Mac', 'Fast lateral air flick for Cmd+Tab or switching tabs and spaces.', 0.55, 0.65, false, `Fast crisp lateral air flick for switching desktop apps or workspace tabs, sleek short soft swoosh. ${DRY}`],
  ['drag-pickup', 'Mac', 'Soft airy upward micro-pop for picking up a draggable item.', 0.5, 0.75, true, `ONLY ONE short crisp soft upward UI bubble lift pop right at the start lasting 80 milliseconds then silence, picking up a draggable card. ${DRY}`],
  ['drag-drop', 'Mac', 'Clean magnetic snap-thud for dropping an item into place.', 0.5, 0.65, true, `Single clean tactile UI drop sound, soft damped magnetic snap thud as a file or card lands cleanly in a folder. ${DRY}`],
  ['trash-empty', 'Mac', 'Crisp paper-crumple sweep for emptying trash or deleting files.', 1.1, 0.65, false, `Classic desktop empty trash sound, brief crisp dry paper crumpling and quick rustle sweep. ${FOLEY}`],
  ['mac-alert', 'Mac', 'Calm single desktop glass alert ping.', 1.0, 0.6, false, `Clean macOS-style desktop glass alert sound, single warm pure resonant crystal harmonic chime, calm and unmistakable. ${DRY}`],
  ['airdrop-chime', 'Mac', 'Sleek shimmering rising triad for AirDrop or wireless file arrival.', 1.2, 0.6, false, `Sleek modern wireless file transfer arrival chime, airy shimmering fast ascending glass chord triad, polished Apple style. ${DRY}`],
  ['slack-knock', 'Mac', 'Playful crisp three-tap wooden marimba chat notification.', 0.7, 0.65, false, `Modern workspace chat notification sound, crisp light three-tap wooden marimba brush-knock, friendly and punchy. ${DRY}`],
  ['volume-pop', 'Mac', 'Classic rounded woody bubble-bloop for volume or slider steps.', 0.5, 0.7, true, `Classic macOS volume step feedback pop, single short warm rounded hollow woody bubble bloop. ${DRY}`],
  ['key-press', 'Mac', 'Single tactile laptop or mechanical keystroke, down and up.', 0.5, 0.7, true, `Single crisp laptop scissor-switch keyboard key press and release, tight clean close-mic keystroke. ${FOLEY}`],
  ['typing', 'Mac', 'About 1.5 seconds of crisp laptop keyboard typing.', 1.6, 0.6, false, `Natural short burst of crisp modern laptop keyboard typing at steady speed for about one and a half seconds. ${FOLEY}`],
  ['click', 'Interface', 'Crisp universal UI button click.', 0.5, 0.75, true, `ONLY ONE single crisp sharp modern software UI button click right at the start lasting 35 milliseconds then complete silence. ${DRY}`],
  ['click-soft', 'Interface', 'Muted soft tap for selections and quiet confirmations.', 0.5, 0.7, true, `Single soft muted gentle UI selection click, low-key warm tactile tap. ${DRY}`],
  ['tap', 'Interface', 'Clean finger tap on glass for touch interfaces.', 0.5, 0.7, true, `Single clean light finger tap on glass touchscreen, crisp subtle resonance. ${FOLEY}`],
  ['toggle', 'Interface', 'Switch flipping on: crisp click with a short rising tone.', 0.5, 0.65, true, `Single tactile UI toggle switch flipping on, clean click paired with a subtle short rising harmonic pip. ${DRY}`],
  ['pop', 'Interface', 'Glossy bubble pop for an item, badge, or tooltip appearing.', 0.5, 0.7, true, `Single crisp modern glossy bubble pop for a UI badge or callout appearing on screen, clean and punchy. ${DRY}`],
  ['pop-soft', 'Interface', 'Gentle muted pop for secondary chips or dots landing.', 0.5, 0.75, true, `ONLY ONE gentle soft rounded hollow UI bubble pop lasting 90 milliseconds then complete silence, subtle muted pop for a small badge appearing. ${DRY}`],
  ['tick', 'Data', 'Tiny crisp pitched tick for animated counters and step markers.', 0.5, 0.75, true, `One single crisp bright miniature wooden pen-click snap, solitary ultra-short 15 millisecond high percussive tick, no echo. ${DRY}`],
  ['shutter', 'Interface', 'Crisp camera shutter snap for screenshots and captured moments.', 0.6, 0.7, false, `Crisp realistic modern camera shutter click and snap for taking a screenshot or photo. ${FOLEY}`],
  ['chime', 'Feedback', 'Warm two-note melodic bell chime for success or a completed step.', 1.6, 0.55, false, `Warm modern two-note ascending melodic glass bell chime for task completion and success, clean bright sustain. ${DRY}`],
  ['ping', 'Feedback', 'Single clear bell ping for attention or a highlighted metric.', 1.3, 0.6, false, `Single clear pure crystalline harmonic bell ping to highlight an important metric or data point. ${DRY}`],
  ['notification', 'Feedback', 'Three ascending marimba notes for a message or alert arriving.', 1.3, 0.6, false, `Clean modern app notification chime, three crisp ascending warm marimba and glass notes, polished and friendly. ${DRY}`],
  ['error', 'Feedback', 'Two soft low descending tones for a wrong step or failed action.', 0.7, 0.65, false, `Modern subtle software UI error sound, two short low descending muted wooden-synth rejection bonks, unmistakable but not harsh. ${DRY}`],
  ['whoosh', 'Transition', 'Medium silky air pass for a scene change or sliding panel. Align hit to cut.', 1.0, 0.55, false, `Smooth modern motion graphics medium air whoosh transition, silky breathy stereo sweep building cleanly to a centered peak and fading smoothly. ${CINEMA}`],
  ['whoosh-short', 'Transition', 'Quick snappy air pass for a card, chip, or label entering.', 0.6, 0.6, false, `Quick tight snappy short air whoosh for a UI card or graphic darting into frame, clean and modern. ${CINEMA}`],
  ['whoosh-deep', 'Transition', 'Heavy cinematic air pass with deep low body for a title or big reveal.', 2.0, 0.5, false, `Heavy cinematic deep whoosh transition with rich low sub air body sweeping smoothly across stereo field into a dramatic peak. ${CINEMA}`],
  ['whip', 'Transition', 'Fast punchy whip-pan swoosh for energetic quick cuts.', 0.55, 0.6, false, `Fast punchy whip pan camera transition swoosh, tight crisp high-energy air snap for quick video edits. ${CINEMA}`],
  ['swipe', 'Transition', 'Fast bright flick for a phone swipe or page change.', 0.55, 0.6, false, `Fast bright airy swipe flick sound for swiping a smartphone screen or flipping a UI card, sleek and light. ${DRY}`],
  ['slide', 'Motion', 'Soft paper-like friction for a card or sheet sliding on a surface.', 0.7, 0.6, false, `Soft smooth matte paper card sliding gently across a clean wooden desk surface, subtle crisp friction. ${FOLEY}`],
  ['page-flip', 'Motion', 'Crisp single paper page turn or card flip.', 0.7, 0.65, false, `Single crisp realistic paper page flip turn, clean close-mic studio paper foley. ${FOLEY}`],
  ['thud', 'Motion', 'Soft damped low landing for a card or panel settling into place.', 0.6, 0.65, true, `Single soft damped low tactile thud as a sleek UI card or heavy paper panel settles firmly into place. ${CINEMA}`],
  ['reverse-cymbal', 'Transition', 'Reversed airy shimmer swell rising cleanly into a cut.', 1.8, 0.55, false, `Clean reversed metallic cymbal shimmer swell rising smoothly in volume and brightness to a crisp abrupt cut point at the end. ${CINEMA}`],
  ['sparkle', 'Accent', 'Shimmering high glass bell cascade for an AI highlight or reveal.', 1.5, 0.55, false, `Delicate crystalline sparkle shimmer cascade of tiny high glass bells and soft airy chimes for a magical product reveal. ${CINEMA}`],
  ['reveal', 'Accent', 'Ethereal shimmer swelling into a warm harmonic reveal hit.', 2.2, 0.55, false, `Modern tech product reveal sound, ethereal shimmering airy swell rising smoothly into a clean warm harmonic glass and soft bass hit. ${CINEMA}`],
  ['impact', 'Accent', 'Deep cinematic bass impact hit for a title, logo, or decisive metric.', 2.0, 0.55, false, `Deep punchy modern cinematic bass impact hit, tight clean transient slam followed by a smooth resonant sub-bass decay. ${CINEMA}`],
  ['sub-drop', 'Accent', 'Deep pitch-diving cinematic sub-bass drop for hero landings.', 1.8, 0.55, false, `Clean deep cinematic sub-bass drop, smooth powerful low-frequency pitch dive descending cleanly for a dramatic headline landing. ${CINEMA}`],
  ['riser', 'Build', '2.5-second modern tension riser building cleanly to a climax hit.', 2.5, 0.55, false, `Modern clean motion graphics tension riser lasting two and a half seconds, filtered air and subtle synth shimmer rising steadily in pitch and intensity to a tight climax at the end. ${CINEMA}`],
  ['riser-long', 'Build', '6-second cinematic tension build rising smoothly to a reveal peak.', 6.0, 0.5, false, `Six-second cinematic tension riser build, smooth airy sweep and subtle harmonic shimmer escalating steadily to a crisp dramatic peak right at the end. ${CINEMA}`],
  ['glitch', 'Accent', 'Short crisp modern digital glitch stutter for a hard cut or error demo.', 0.7, 0.6, false, `Short crisp modern digital data glitch stutter, tight electronic micro-static and buffer-skip accent lasting under a second. ${CINEMA}`],
];

const args = process.argv.slice(2);
const force = args.includes('--force');
const only = new Set(args.filter(a => !a.startsWith('--')));
const base = (process.env.ELEVENLABS_BASE_URL || 'https://api.elevenlabs.io').replace(/\/$/, '');
const headers = { 'Content-Type': 'application/json' };
if (process.env.ELEVENLABS_API_KEY && !process.env.ELEVENLABS_API_KEY.startsWith('keydillo:')) {
  headers['xi-api-key'] = process.env.ELEVENLABS_API_KEY;
}

const manifest = JSON.parse(await readFile(MANIFEST_PATH, 'utf8'));
for (const [slug, category, use, seconds, influence, oneShot, prompt] of SPECS) {
  if (only.size && !only.has(slug)) continue;
  const target = join(SFX_DIR, `${slug}.wav`);
  if (existsSync(target) && !force) {
    console.log(`${slug.padEnd(22)} exists`);
    continue;
  }
  const res = await fetch(`${base}/v1/sound-generation?output_format=wav_48000`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ text: prompt, duration_seconds: seconds, prompt_influence: influence, model_id: MODEL }),
    signal: AbortSignal.timeout(90000),
  });
  if (!res.ok) throw new Error(`${slug}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  const mastered = masterWav(Buffer.from(await res.arrayBuffer()), { oneShot });
  await writeFile(target, mastered.wav);
  manifest.effects[slug] = {
    file: `${slug}.wav`,
    source: 'elevenlabs',
    category,
    license: 'ElevenLabs v3',
    use,
    seconds: mastered.seconds,
    hit: mastered.hit,
    gain: mastered.gain,
    prompt,
  };
  console.log(`${slug.padEnd(22)} ok  ${mastered.seconds}s hit=${mastered.hit}s gain=${mastered.gain}`);
}
await writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
