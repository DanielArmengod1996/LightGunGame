# Audio assets

Facility 13 creates its weapon, reload, impact, monster, civilian, door, alarm, pickup, explosion, ambience, and music sounds at runtime with the Web Audio API.

This intentional local fallback avoids external downloads and keeps the complete game usable offline after the npm dependencies are installed. The synthesis implementation is in `src/audio.js`.
