#!/usr/bin/env python3
"""Generate the German voice lines as MP3 files: public/audio/de/<key>.mp3

Reads every line from src/content/voice-lines.ts, so the text lives in one place.
Uses edge-tts (free, no account or key; Microsoft's neural German voices).

  pip install edge-tts
  python3 scripts/generate-voice.py            # make the files that are missing
  python3 scripts/generate-voice.py --force    # make all again (after changing a text or the voice)
  python3 scripts/generate-voice.py --list     # only show the lines, no network needed
  python3 scripts/generate-voice.py --voice de-DE-AmalaNeural --rate=-15%

Needs internet access to Microsoft's speech service, so run it on your own computer.
NOT TESTED from the build container (it could not reach the service): listen to every file once.
Limit: edge-tts cannot say a bare letter *sound* (/b/ instead of "Be"). From the words phase on, use a service
with SSML phonemes (Azure Speech or Google Cloud Text-to-Speech) for those lines.
"""
import argparse
import asyncio
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINES = ROOT / "src" / "content" / "voice-lines.ts"
OUT = ROOT / "public" / "audio" / "de"


def read_lines() -> dict[str, str]:
    text = LINES.read_text(encoding="utf-8")
    found = re.findall(r"""['"]([\w-]+)['"]\s*:\s*(['"])(.*?)\2\s*,""", text)
    return {key: value for key, _, value in found}


async def main() -> int:
    p = argparse.ArgumentParser()
    p.add_argument("--voice", default="de-DE-KatjaNeural")
    p.add_argument("--rate", default="-10%", help="speaking speed, e.g. -15%%")
    p.add_argument("--pitch", default="+0Hz")
    p.add_argument("--force", action="store_true")
    p.add_argument("--list", action="store_true")
    args = p.parse_args()

    lines = read_lines()
    if not lines:
        print("No voice lines found in", LINES, file=sys.stderr)
        return 1
    if args.list:
        for key, text in lines.items():
            print(f"{key:12} {text}")
        return 0

    import edge_tts  # imported late so --list works without it

    OUT.mkdir(parents=True, exist_ok=True)
    for key, text in lines.items():
        target = OUT / f"{key}.mp3"
        if target.exists() and not args.force:
            print("skip ", key)
            continue
        await edge_tts.Communicate(text, args.voice, rate=args.rate, pitch=args.pitch).save(str(target))
        print("wrote", target.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
