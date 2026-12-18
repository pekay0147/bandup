"""python gen_spell.py <Kokoro model directory> (same model as gen_say.py).
Requires kokoro-onnx 0.6.1, soundfile with MP3 support, numpy, scipy and ffmpeg.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import butter, sosfilt


# British citation forms. Keep the adjective and noun readings used by the quiz.
READINGS = {
    "thirteen": "θˌɜːtˈiːn",
    "separate": "sˈɛpəɹət",
    "survey": "sˈɜːveɪ",
    "project": "pɹˈɒdʒɛkt",
    "check up": "tʃˈɛkʌp",
    "medieval": "mˌɛdiˈiːvəl",
    "automobile": "ˈɔːtəməbiːl",
    "February": "fˈɛbɹuəɹi",
    "January": "dʒˈanjuəɹi",
    "July": "dʒʊlˈaɪ",
    "autumn": "ˈɔːtəm",
    "glacier": "ɡlˈasiə",
    "cooperation": "kəʊˌɒpəɹˈeɪʃən",
    "non-renewable": "nˌɒnɹɪnjˈuːəbəl",
    "classroom": "klˈɑːsɹuːm",
    "bathroom": "bˈɑːθɹuːm",
    "past": "pˈɑːst",
    "after": "ˈɑːftə",
    "pass": "pˈɑːs",
    "path": "pˈɑːθ",
    "castle": "kˈɑːsəl",
    "basketball court": "bˈɑːskɪtbɔːl kˈɔːt",
    "master's": "mˈɑːstəz",
    "disaster": "dɪzˈɑːstə",
    "passport": "pˈɑːspɔːt",
}


def pronunciation(tokenizer, word):
    phones = READINGS.get(word) or tokenizer.phonemize(word, lang="en-gb")
    # Kokoro's single tokens for diphthongs and affricates.
    for ipa, token in [("eɪ", "A"), ("aɪ", "I"), ("əʊ", "Q"), ("aʊ", "W"),
                       ("ɔɪ", "Y"), ("tʃ", "ʧ"), ("dʒ", "ʤ")]:
        phones = phones.replace(ipa, token)
    if not phones or tokenizer.known(phones) != phones:
        raise ValueError(word)
    return phones + "."


def master(samples, sr):
    audio = sosfilt(butter(2, 55, "highpass", fs=sr, output="sos"), samples)
    # Measure active 10 ms frames so pauses don't change the gain.
    frame = sr // 100
    blocks = audio[:len(audio)//frame*frame].reshape(-1, frame)
    power = np.mean(blocks**2, axis=1)
    active = np.flatnonzero(power > power.max() * 1e-5)
    start = max(0, (active[0]-6)*frame)
    end = (active[-1]+10)*frame
    audio = audio[start:end]
    rms = np.sqrt(power[power > power.max()*0.003].mean())
    audio *= min(0.112/rms, 0.82/np.max(np.abs(audio)))
    fade = np.linspace(0, 1, frame)
    audio[:frame] *= fade
    audio[-frame:] *= fade[::-1]
    return np.pad(audio, (5*frame, 6*frame))


def trim_tail(path, audio, sr):
    # A faint breath sometimes follows the word. Only cut after the last
    # strong syllable and a sustained quiet stretch. Copy whole MP3 frames.
    frame = sr // 100
    blocks = audio[:len(audio)//frame*frame].reshape(-1, frame)
    power = np.mean(blocks**2, axis=1)
    peak = power.max()
    last = np.flatnonzero(power > peak * 0.005)[-1]
    quiet = silent = 0
    for i in range(last + 1, len(power)):
        quiet = quiet + 1 if power[i] < peak * 0.0002 else 0
        silent = silent + 1 if power[i] < peak * 0.00005 else 0
        # A separate click can be closer to a short vowel than a breath.
        click = silent == 11 and np.any(power[i+1:] > peak * 0.00005)
        # Isolated transient after the final consonant (e.g. "up").
        spike = (power[i] > peak * 0.00016 and max(power[i-8:i]) < peak * 0.00032
                 and not np.any(power[i+2:] > peak * 0.0001))
        if quiet == 20 or click or spike:
            stop = i - (4 if spike else 3 if click else 5)
            trimmed = path.with_suffix(".trim.mp3")
            subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(path),
                            "-t", str(stop/100), "-c", "copy", str(trimmed)], check=True)
            result, rate = sf.read(trimmed)
            if rate != sr or not np.array_equal(result, audio[:len(result)]) or abs(result[-1]) >= 0.005:
                raise ValueError(path)
            trimmed.replace(path)
            return result
    return audio


def main(folder):
    model = Kokoro(str(folder/"kokoro-v1.0.onnx"), str(folder/"voices-v1.0.bin"))
    data = json.loads(Path("data/listening.json").read_text(encoding="utf8"))
    out = Path("audio/spell2")
    out.mkdir(parents=True, exist_ok=True)
    seen = {}
    for category in data["categories"]:
        for word, *_ in category["words"]:
            name = re.sub("[^a-z0-9]+", "-", word.lower()).strip("-")
            if seen.setdefault(name, word) != word:
                raise ValueError(f"Filename collision for {word}")
            phones = pronunciation(model.tokenizer, word)
            samples, sr = model.create(phones, voice="bf_emma", speed=0.95,
                                       is_phonemes=True, trim=False)
            audio = master(samples, sr)
            path = out / f"{name}.mp3"
            temp = path.with_suffix(".part.mp3")
            sf.write(temp, audio, sr, compression_level=0.1)
            decoded, rate = sf.read(temp)
            if rate != sr or not (0.35 < len(decoded)/sr < 3 and 0.2 < abs(decoded).max() < 1):
                raise ValueError(word)
            decoded = trim_tail(temp, decoded, sr)
            temp.replace(path)
            print(word, phones, round(len(decoded)/sr, 2), flush=True)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
