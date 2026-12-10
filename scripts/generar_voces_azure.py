"""Genera los audios de la app con la voz peruana de Azure (es-PE-CamilaNeural).

Necesita dos variables de entorno (en GitHub van como secretos del repositorio):
  AZURE_SPEECH_KEY     clave del recurso de Voz de Azure
  AZURE_SPEECH_REGION  región del recurso, por ejemplo eastus

Lee www/frases.json y escribe un .mp3 por frase en www/audio/.
"""
import json, os, re, sys, time, unicodedata, urllib.request, urllib.error
from pathlib import Path

VOZ = os.environ.get("VOZ", "es-PE-CamilaNeural")
KEY = os.environ["AZURE_SPEECH_KEY"].strip()
REGION = os.environ["AZURE_SPEECH_REGION"].strip().lower().replace(" ", "")
URL = f"https://{REGION}.tts.speech.microsoft.com/cognitiveservices/v1"


def slug(t):
    t = t.lower().replace("ñ", "ny")
    t = "".join(c for c in unicodedata.normalize("NFD", t) if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def ssml(f):
    inner = f.get("x") or esc(f["t"])
    return (f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="es-PE">'
            f'<voice name="{VOZ}"><prosody rate="-10%">{inner}</prosody></voice></speak>')


def sintetizar(f):
    req = urllib.request.Request(URL, data=ssml(f).encode("utf-8"), method="POST", headers={
        "Ocp-Apim-Subscription-Key": KEY,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
        "User-Agent": "aprendo-a-leer",
    })
    for intento in range(6):
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 503) and intento < 5:
                time.sleep(2 + intento * 3)
                continue
            sys.exit(f"Azure respondió {e.code} para «{f['t']}»: {e.read()[:300]!r}. Revisa la clave y la región.")


def main():
    frases = json.load(open("www/frases.json", encoding="utf-8"))
    out = Path("www/audio"); out.mkdir(parents=True, exist_ok=True)
    for f in frases:
        (out / f"{slug(f['t'])}.mp3").write_bytes(sintetizar(f))
        time.sleep(0.4)
    print(len(frases), "audios con", VOZ)


if __name__ == "__main__":
    main()
