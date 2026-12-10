import math
import sys

width, height = 960, 540
sun, moon = 116, 124
sky = (7, 12, 24)
header = f"P6\n{width} {height}\n255\n".encode()
sunlight = bytearray()
for y in range(height):
    for x in range(width):
        dx, dy = x - width // 2, y - height // 2
        radius = math.hypot(dx, dy)
        angle = math.atan2(dy, dx)
        rays = 1 + 0.32 * math.cos(2 * angle) + 0.16 * math.cos(8 * angle) + 0.08 * math.sin(13 * angle)
        glow = math.exp(-max(0, radius - sun) / (32 * rays))
        limb = min(1, max(0, sun + 0.5 - radius))
        light = limb * (0.65 + 0.35 * math.sqrt(max(0, 1 - (radius / sun) ** 2)))
        sunlight.extend(min(255, round(night + halo * glow + disc * light))
                        for night, halo, disc in zip(sky, (174, 109, 57), (83, 136, 158)))

for frame in range(120):
    pixels = sunlight.copy()
    center = round(width / 2 + (frame / 119 - 0.5) * 5 * sun)
    for dy in range(-moon, moon + 1):
        half = math.isqrt(moon ** 2 - dy ** 2)
        start = 3 * ((height // 2 + dy) * width + center - half)
        row = bytes(sky) * (2 * half + 1)
        pixels[start:start + len(row)] = row
    sys.stdout.buffer.write(header)
    sys.stdout.buffer.write(pixels)
