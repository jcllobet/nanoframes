import { run } from '../../src/media.mjs';

export async function probeVideo(file, countFrames = false) {
  const { streams, format } = JSON.parse(await run('ffprobe', ['-v','error', ...(countFrames ? ['-count_frames'] : []), '-show_streams','-show_format','-of','json',file]));
  const video = streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic);
  const audio = streams.find(s => s.codec_type === 'audio');
  if (!video) throw new Error(`No video in ${file}`);
  const [n,d] = video.avg_frame_rate.split('/').map(Number);
  const fps = n/d, seconds = Number(format.duration ?? video.duration), pictureSeconds = Number(video.duration ?? seconds);
  if (!(fps > 0 && Number.isFinite(fps) && seconds > 0)) throw new Error(`Unknown frame rate or duration: ${file}`);
  const rotate = Math.abs(video.side_data_list?.find(s => s.rotation)?.rotation ?? video.tags?.rotate ?? 0) % 180 === 90;
  const media = { width:rotate ? video.height : video.width, height:rotate ? video.width : video.height, seconds, pictureSeconds, fps,
    audio: audio ? { hz:Number(audio.sample_rate), channels:audio.channels } : null };
  return { video, audio, media, rate:[n,d] };
}
