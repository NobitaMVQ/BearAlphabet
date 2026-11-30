/**
 * Everything the game says, by key. The text is what a person records or what the speech generator reads.
 * The game plays public/audio/de/<key>.mp3 when it exists and falls back to the browser's German voice.
 * Keys: prompt-<id> (a fire! put out the letter/number), name-<id> (what it is called), plus the shared lines.
 * Keep each entry on one line and end it with a comma: scripts/generate-voice.py reads this file.
 */
export const VOICE_LINES: Record<string, string> = {
  'cat-letters': 'Buchstaben',
  'cat-numbers': 'Zahlen',
  cheer: 'Super gemacht!',
  'star-1': 'Du hast einen Stern!',
  'star-2': 'Zwei Sterne! Toll!',
  'star-3': 'Drei Sterne! Du bist ein Feuerwehr-Star!',

  'prompt-a': 'Oh nein, ein Feuer! Lösche das A!',
  'name-a': 'A',

  'prompt-0': 'Oh nein, ein Feuer! Lösche die Null!',
  'prompt-1': 'Oh nein, ein Feuer! Lösche die Eins!',
  'prompt-2': 'Oh nein, ein Feuer! Lösche die Zwei!',
  'prompt-3': 'Oh nein, ein Feuer! Lösche die Drei!',
  'prompt-4': 'Oh nein, ein Feuer! Lösche die Vier!',
  'prompt-5': 'Oh nein, ein Feuer! Lösche die Fünf!',
  'prompt-6': 'Oh nein, ein Feuer! Lösche die Sechs!',
  'prompt-7': 'Oh nein, ein Feuer! Lösche die Sieben!',
  'prompt-8': 'Oh nein, ein Feuer! Lösche die Acht!',
  'prompt-9': 'Oh nein, ein Feuer! Lösche die Neun!',
  'name-0': 'Null',
  'name-1': 'Eins',
  'name-2': 'Zwei',
  'name-3': 'Drei',
  'name-4': 'Vier',
  'name-5': 'Fünf',
  'name-6': 'Sechs',
  'name-7': 'Sieben',
  'name-8': 'Acht',
  'name-9': 'Neun',
};
