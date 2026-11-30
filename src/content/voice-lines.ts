/**
 * Everything the game says, by key. The text is what a person records or what the speech generator reads.
 * The game plays public/audio/de/<key>.mp3 when it exists and falls back to the browser's German voice.
 */
export const VOICE_LINES: Record<string, string> = {
  'prompt-a': 'Oh nein, ein Feuer! Lösche das A!',
  'letter-a': 'A',
  cheer: 'Super gemacht!',
  'star-1': 'Du hast einen Stern!',
  'star-2': 'Zwei Sterne! Toll!',
  'star-3': 'Drei Sterne! Du bist ein Feuerwehr-Star!',
};
