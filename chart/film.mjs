export default {
  size: [720, 720], fps: 24,
  scenes: [{ id: 'chart', src: 'bars.js', duration: 96, props: { data: 'transit.csv', title: 'The city changes gears', unit: 'trips per 100 residents' } }],
};
