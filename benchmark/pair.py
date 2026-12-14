import hashlib
import json
import secrets
import subprocess
import sys
import tempfile
from pathlib import Path


BALLOT = """Watch A once without the brief. Before watching another film, write:
What happened? What convinced you? What is still unclear?

A:

Watch the remaining cut(s). What did each show differently?

Which would you send unchanged? Pick by letter, a tie, or none:

What decided it? Give a timestamp if possible:

Return this before anyone reveals the versions.
"""


def prepare(source, target):
    info = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', source
    ])
    media = json.loads(info)
    streams = media['streams']
    if sorted(s['codec_type'] for s in streams) != ['audio', 'video']:
        sys.exit(f'{source}: expected one video and one audio stream, with captions in the picture')
    video = next(s for s in streams if s['codec_type'] == 'video')
    audio = next(s for s in streams if s['codec_type'] == 'audio')
    if (video['codec_name'], audio['codec_name'], video['avg_frame_rate']) != ('h264', 'aac', '24/1'):
        sys.exit(f'{source}: expected H.264, AAC and 24 fps')
    subprocess.run([
        'ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', source, '-map', '0:v', '-map', '0:a',
        '-map_metadata', '-1', '-map_metadata:s', '-1', '-map_chapters', '-1', '-c', 'copy', target
    ], check=True)
    decoded = subprocess.run([
        'ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-abort_on', 'empty_output_stream', '-i', target,
        '-af', 'astats=metadata=1:reset=0,ametadata=print:key=lavfi.astats.Overall.Peak_level:file=-',
        '-f', 'null', '-'
    ], stdout=subprocess.PIPE, check=True)
    if not decoded.stdout or decoded.stdout.rstrip().endswith(b'=-inf'):
        sys.exit(f'{source}: empty or silent audio')
    return video['width'], video['height'], float(media['format']['duration'])


def digest(path):
    with path.open('rb') as film:
        return hashlib.file_digest(film, 'sha256').hexdigest()


def compare(inputs, output):
    if output.exists():
        sys.exit(f'{output} already exists. Choose a new directory.')
    sources = [source.resolve(strict=True) for source in inputs]
    secrets.SystemRandom().shuffle(sources)
    with tempfile.TemporaryDirectory(dir=output.parent) as temp:
        root = Path(temp) / 'pair'
        review = root / 'review'
        review.mkdir(parents=True)
        films = [review / f'{label}.mp4' for label in 'ABC'[:len(sources)]]
        sizes = [prepare(src, film) for src, film in zip(sources, films)]
        if len({size[:2] for size in sizes}) != 1:
            sys.exit('Different picture sizes. Check the exports against the brief.')
        if len({digest(film) for film in films}) != len(films):
            sys.exit('Identical exports after removing metadata. No comparison to make.')
        key = []
        for source, film, (width, height, seconds) in zip(sources, films, sizes):
            print(f'{film.name}: {width}×{height}, {seconds:.3f}s')
            key.append(f'{film.name}: {source}\nOriginal SHA-256: {digest(source)}')
        (review / 'ballot.txt').write_text(BALLOT)
        (root / 'reveal.txt').write_text('\n'.join(key) + '\n')
        root.rename(output)
    print(f'Share only {output / "review"}. Playback checks do not establish factual accuracy.')


if __name__ == '__main__':
    if len(sys.argv) not in (4, 5):
        sys.exit('Usage: python3 benchmark/pair.py FIRST.mp4 SECOND.mp4 [THIRD.mp4] NEW_DIRECTORY')
    try:
        compare(map(Path, sys.argv[1:-1]), Path(sys.argv[-1]))
    except (OSError, subprocess.CalledProcessError) as error:
        sys.exit(f'Cannot prepare comparison: {error}')
