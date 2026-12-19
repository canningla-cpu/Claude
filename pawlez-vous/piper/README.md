# Natural voices (Safari version)

Free, open-source text-to-speech that runs on the phone: nothing is sent anywhere.

- `natural.js`: Pawlez-vous voice engine (bundled with ONNX Runtime Web, MIT licence).
- `piper_phonemize.*`: Piper phonemizer built with eSpeak NG (GPL-3.0). Source: github.com/rhasspy/piper-phonemize and github.com/rhasspy/espeak-ng.
- `ort-wasm*.wasm`: ONNX Runtime Web 1.18 (MIT).
- Voices download on first use from huggingface.co/diffusionstudio/piper-voices (a mirror of rhasspy/piper-voices) and are cached on the phone.

Voices used: Cori (British, female), Lessac (American, female), Northern English male (British), Ryan (American, male).
Each voice has its own dataset licence, listed in its MODEL_CARD on Hugging Face. Some are for non-commercial use only,
so check them before using Pawlez-vous commercially.
