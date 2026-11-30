# Generates a seamless-loop soft brown noise (procedural, no third-party source).
import math, random, struct, sys, wave
RATE, SECONDS, FADE = 22050, 20, 2.0
random.seed(43043)
n = RATE * SECONDS
fade = int(RATE * FADE)
total = n + fade
# brown noise: integrated white noise with leak, then a one-pole low-pass for softness
x, lp, out = 0.0, 0.0, []
for _ in range(total):
    x = 0.997 * x + random.uniform(-1, 1) * 0.02
    lp += 0.08 * (x - lp)
    out.append(lp)
# remove DC, normalise to -14 dBFS peak-ish (quiet, the app also scales volume)
mean = sum(out) / total
out = [v - mean for v in out]
peak = max(abs(v) for v in out)
out = [v / peak * 0.2 for v in out]
# seamless loop: crossfade the extra tail into the head (equal power)
loop = out[:n]
for i in range(fade):
    t = i / fade
    loop[i] = out[n + i] * math.cos(t * math.pi / 2) + out[i] * math.sin(t * math.pi / 2)
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE)
    w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, v)) * 32767)) for v in loop))
