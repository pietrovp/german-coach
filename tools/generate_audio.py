"""Convierte las líneas del curso en audio y sonidos con Piper.

Uso: python tools/generate_audio.py lineas.json CARPETA_DE_VOCES [--redo ids.json] [--shard i/n]
Solo genera lo que falta. Requiere: pip install piper-tts, y ffmpeg.
"""
import json, os, re, subprocess, sys, unicodedata
import numpy as np
from piper import PiperVoice, SynthesisConfig

lines = json.load(open(sys.argv[1], encoding="utf8"))
voices_dir = sys.argv[2]
arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None
redo = set(json.load(open(arg("--redo")))) if arg("--redo") else set()
shard, total = map(int, (arg("--shard") or "0/1").split("/"))
OUT = "public/audio"
PITCH = {"murat": 0.93, "jana": 1.0, "huber": 1.0, "brandl": 0.95, "tu": 1.0}
cache = {}

def voice(name):
    if name not in cache:
        cache[name] = PiperVoice.load(f"{voices_dir}/de_DE-{name}.onnx")
    return cache[name]

def say(v, text, scale):
    # Algunas voces solo conocen la ç de una pieza; otras, la de dos.
    whole = "\u0327" not in v.config.phoneme_id_map
    parts = []
    for sentence in v.phonemize(text):
        sounds = "".join(sentence)
        ids = v.phonemes_to_ids(list(unicodedata.normalize("NFC", sounds) if whole else sounds))
        a = v.phoneme_ids_to_audio(ids, SynthesisConfig(length_scale=scale))
        parts += [np.asarray(a[0] if isinstance(a, tuple) else a).squeeze(), np.zeros(int(v.config.sample_rate * 0.18), dtype="float32")]
    a = np.concatenate(parts)
    a = a / max(np.abs(a).max(), 1e-6)
    rms = np.sqrt((a[np.abs(a) > 0.02] ** 2).mean())
    return np.clip(a * min(0.17 / rms, 1.0), -1, 1)

for l in lines["audio"][shard::total]:
    v, k = voice(l["voice"]), PITCH[l["who"]]
    for suffix, scale in (("", 1.08), ("-s", 1.6)):
        path = f"{OUT}/{l['id']}{suffix}.mp3"
        if os.path.exists(path) and l["id"] not in redo:
            continue
        a, sr = say(v, l["de"], scale * k), v.config.sample_rate
        pad = np.zeros(int(sr * 0.12), dtype="float32")
        raw = np.concatenate([pad, a, pad]).astype("float32").tobytes()
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(int(sr * k)), "-ac", "1", "-i", "-",
                        "-ar", "24000", "-b:a", "48k", "-map_metadata", "-1", path], input=raw, check=True)

if shard == 0:
    v, table = voice("thorsten-medium"), {}
    ipa = lambda t: unicodedata.normalize("NFC", " ".join("".join(s) for s in v.phonemize(t)))
    clean = lambda s: [w for w in re.split(r"\s+", re.sub(r"[.,!?;:…\"()]", " ", s).strip()) if w]
    for t in lines["phones"]:
        words = [w for w in t.split() if re.search(r"\w", w)]
        parts = clean(ipa(t))
        if len(parts) != len(words):  # eSpeak a veces junta o separa palabras
            parts = ["".join(clean(ipa(w))) for w in words]
        table[t] = " ".join(p.replace("ɔø", "ɔʏ").replace("ˈ", "").replace("ˌ", "") for p in parts)
    os.makedirs("src/content/generated", exist_ok=True)
    json.dump(table, open("src/content/generated/phones.json", "w", encoding="utf8"), ensure_ascii=False, indent=0)
    keep = {f"{l['id']}{s}.mp3" for l in lines["audio"] for s in ("", "-s")}
    for f in os.listdir(OUT):
        if f.endswith(".mp3") and f not in keep:
            os.remove(f"{OUT}/{f}")
