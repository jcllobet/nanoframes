export default {
  size: [960, 540],
  fps: 30,
  css: 'film.css',
  scenes: [
    { id: 'opening', src: 'scenes/opening.js', duration: 90, props: { title: 'Two tones.', sub: 'One pulse.' } },
    { id: 'scope', src: 'scenes/scope.js', after: 'opening', duration: 150, footage: { src: 'assets/scope.mp4', trim: 30 }, props: { calloutAt: 30 } },
    { id: 'end', src: 'scenes/end.js', after: 'scope', overlap: 15, duration: 75, props: { fadeFrames: 15 } },
  ],
  audio: [{ src: 'assets/beat.wav', scene: 'scope', trim: 30, duration: 150, gain: 0.72 }],
};
