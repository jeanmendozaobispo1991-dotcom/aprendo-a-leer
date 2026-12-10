"""Genera los audios de la app con una voz neuronal de Piper.

Uso: python scripts/generar_voces.py ruta/al/modelo.onnx
Lee www/frases.json y escribe un .mp3 por frase en www/audio/.
Para usar tu propia voz, reemplaza cualquier .mp3 de www/audio con tu grabación
(mismo nombre de archivo) y quita la generación en el flujo de trabajo.
"""
import json, re, subprocess, sys, unicodedata, wave
from pathlib import Path
try:
    from piper_tts import PiperVoice, SynthesisConfig
except ImportError:
    from piper import PiperVoice, SynthesisConfig


def slug(t):
    t = t.lower().replace("ñ", "ny")
    t = "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def main():
    voice = PiperVoice.load(sys.argv[1])
    frases = json.load(open("www/frases.json", encoding="utf-8"))
    out = Path("www/audio"); out.mkdir(parents=True, exist_ok=True)
    tmp = Path("/tmp/voces"); tmp.mkdir(exist_ok=True)
    trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.05"
    for f in frases:
        key = slug(f["t"])
        wav = tmp / f"{key}.wav"
        with wave.open(str(wav), "wb") as w:
            voice.synthesize_wav(f.get("d", f["t"]), w, syn_config=SynthesisConfig(length_scale=f.get("ls", 1.15)))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-af", trim,
                        "-ac", "1", "-b:a", "64k", str(out / f"{key}.mp3")], check=True)
        print(key)
    print(len(frases), "audios")


if __name__ == "__main__":
    main()
