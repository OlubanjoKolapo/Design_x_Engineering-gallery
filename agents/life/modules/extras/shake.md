## Extra: Jitter (error shake)

A short horizontal shake that says "that didn't work" without words. Use it **only** for errors and blocked actions.

- **Amplitude and count:** use the `error` token from the Motion feel section (for example, 1 soft shake for Fluid or 3 decaying wiggles for Playful). The shake runs on the field or button that failed, never on the whole screen.
- **At the same time:** the border turns to the error colour, and the error message slides down 4 px and fades in. Add the error haptic if Haptics is chosen.
- **Never** shake for validation while the user is still typing. Shake only on submit or blur.
- **Reduce Motion:** no shake. Show the colour and message only.
