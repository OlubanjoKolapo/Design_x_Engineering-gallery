## Extra: Sound

Tiny, optional interface sounds on key moments. **Off by default**, with a clear toggle in settings.

- **The palette:** at most 4 sounds:
  - a soft *tick* (toggle and selection)
  - a *pop* (like or save)
  - a *chime* (success: purchase, publish or send)
  - a muted *thud* (error)
- Each sound is 40–120 ms long and under 15 KB. Normalise them all to the same quiet level (around −24 LUFS) and play them at 30–50% volume.
- **Never** play a sound on scroll, hover, navigation or every tap. Never play two at once, and never play one when the device is in silent mode.
- Sounds must have no meaning that isn't also shown on screen.
- **Licensing:** use original or properly licensed sounds only, and list their source in the README.
<!-- platform:native -->
- **Implementation:** preload the sounds with `expo-audio` (or the audio library the project already uses). Respect the silent switch on iOS (don't set `playsInSilentMode`) and the system's media volume on Android.
<!-- /platform -->
<!-- platform:web -->
- **Implementation:** use the Web Audio API with pre-decoded buffers, created only after the first user gesture. Respect `prefers-reduced-motion` as a hint for "less stimulation", and keep a persistent mute in localStorage.
<!-- /platform -->
