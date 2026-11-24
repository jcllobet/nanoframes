import { spawnSync } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { ffmpeg, numbered } from '../../src/media.mjs';

/** Extract by decoded frame number, not by seeking to a rounded timestamp. */
export async function extractFrames(movie, frames, folder) {
  await mkdir(folder,{recursive:true});
  const sorted = [...new Set(frames)].sort((a,b) => a-b);
  if (sorted.length) await ffmpeg(['-i',movie,'-map','0:v:0','-an','-vf',`select='${sorted.map(n => `eq(n,${n})`).join('+')}'`,'-fps_mode','passthrough','-start_number','0',join(folder,'%08d.png')]);
  return new Map(sorted.map((f,i) => [f,join(folder,numbered(i))]));
}

const normalize = 'pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=160:96:flags=area,setsar=1,format=rgb24';

function thumbnail(file) {
  const result = spawnSync('ffmpeg',['-nostdin','-v','error','-i',file,'-frames:v','1','-vf',normalize,'-f','rawvideo','-'],{maxBuffer:1024*1024});
  if (result.status !== 0 || result.stdout?.length !== 160*96*3) throw new Error(`Cannot compare ${file}: ${result.error?.message || result.stderr}`);
  return result.stdout;
}

/** Compare RGB thumbnails on a 0–255 scale. A local tile check catches changes hidden by a mostly static background. */
export async function comparePictures(before, after, differenceFile) {
  const a = thumbnail(before), b = thumbnail(after), tiles = new Float64Array(60);
  let sum = 0;
  for (let p=0; p<160*96; p++) {
    const i=p*3, error=(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3;
    tiles[Math.floor(p/160/16)*10 + Math.floor(p%160/16)] += error;
    sum += error;
  }
  const mean = sum/(160*96), worstTile = Math.max(...tiles)/256;
  const match = mean <= 3 && worstTile <= 12;
  if (!match) await ffmpeg(['-i',before,'-i',after,'-filter_complex',"[0:v]pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=480:288,setsar=1,format=gbrp[a];[1:v]pad=ceil(iw/2)*2:ceil(ih/2)*2,scale=480:288,setsar=1,format=gbrp[b];[a][b]blend=all_mode=difference",'-frames:v','1',differenceFile]);
  return {match,mean:+mean.toFixed(3),worstTile:+worstTile.toFixed(3)};
}
