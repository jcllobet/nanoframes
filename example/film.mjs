export default {
  size:[960,540], fps:30,
  scenes:[
    {id:'opening', src:'scenes/opening.html', duration:90, poses:{tones:0,pulse:24}, motion:'scenes/move.js', props:{tracks:{'.hero':['transform'],'.hero span':['opacity']}}},
    {id:'scope', src:'scenes/scope.html', after:'opening', duration:150, footage:{src:'assets/scope.mp4',trim:30}, poses:{listen:0,notice:30,explain:42}, motion:'scenes/move.js', props:{tracks:{'.callout':['opacity']}}},
    {id:'end', src:'scenes/end.html', after:'scope', overlap:15, duration:75, poses:{incoming:0,result:15}, motion:'scenes/move.js', props:{tracks:{'.panel':['opacity']}}}
  ],
  audio:[
    {src:'assets/beat.wav',scene:'scope',trim:30,duration:150,gain:0.72},
    {src:'assets/sfx/whoosh.flac',scene:'opening',at:81,gain:0.12},
    {src:'assets/sfx/pop.flac',scene:'scope',at:29,gain:0.23},
    {src:'assets/sfx/chime.flac',scene:'end',at:14,gain:0.12}
  ]
};
