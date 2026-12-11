# Bol (बोल)

**A voice for anyone who can't speak right now.**

After a stroke, after throat or mouth surgery, on a ventilator in the ICU, with advanced Parkinson's or ALS, or as a child who is non-verbal: millions of people can understand everything but can't say *"I'm in pain"*, *"I need the toilet"* or *"call my daughter"*. Families end up guessing. Dedicated speech devices cost lakhs, and most apps are English-only.

Bol turns any phone into a talking picture board. Tap a picture and the phone says it out loud, in **English or Hindi**.

- **Use it in the browser:** https://dev270303.github.io/bol/
- **Android app (APK):** [bol.apk](https://dev270303.github.io/bol/bol.apk), about 40 KB. It uses the phone's own text-to-speech voice and works fully offline.

## What it does

- **Big picture tiles** for the things that matter in a hospital bed or at home: water, toilet, pain, change position, suction, cold, medicine, glasses, call the nurse, call family, yes, no, wait, thank you.
- **"Where does it hurt?" body map:** tap the body part, then how bad it is. Bol says *"My chest hurts, it hurts a lot."*
- **SOS button:** repeats *"Help me, please! Call a doctor or nurse right now!"* every few seconds and flashes the screen until it's tapped again.
- **Big text mode:** shows the last sentence full-screen, for noisy wards or people who are hard of hearing.
- **Type to speak,** and **"Mine"** for saved phrases like *"My name is Asha. I had a stroke. I understand everything."*
- **Hindi in the right gender:** choose man (करता हूँ) or woman (करती हूँ).
- **Made for shaky hands:** three tile sizes, and press-and-hold mode so accidental taps don't speak.
- **Private:** nothing is recorded or sent anywhere.

## How it's built

| Part | Details |
|---|---|
| App | Plain HTML, CSS and JavaScript. The board lives in `board.js`: each tile has an emoji, a short label and the full sentence, in English and Hindi. |
| Speech | In the browser: the Web Speech API (`speechSynthesis`) picking an `en-IN` or `hi-IN` voice. In the Android app: Android's `TextToSpeech` through a JavaScript bridge, because Android WebView has no `speechSynthesis`. |
| Android | The same dependency-free WebView shell as [Proof](https://github.com/dev270303/proof), with text-to-speech added. The web app is served from inside the APK, so it works offline. |
| Settings | `localStorage`: language, voice speed, tile size, hold-to-speak, gender and saved phrases. |
| APK build | `android/build_apk.py` uses only the SDK tools: aapt2, javac, d8, zipalign and apksigner. |

**No Hindi voice?** On Android go to Settings → Text-to-speech → Google → Install voice data → Hindi.

```sh
cd android && python build_apk.py .   # -> android/dist/bol.apk
```

## Licence

MIT. Made by [Dev Agarwal](https://dev270303.github.io/).
