export const subtitles = [
  'Oh, eccoti!',
  'Hai fatto in tempo.',
  'Nora mi ha appena portato la tua letterina.',
  'Avvicinati al camino.',
  'Mi racconti cosa hai disegnato qui,',
  'accanto alla stella?',
];
export const lines = {
  it: subtitles,
  en: [
    'Oh, there you are!',
    'You’re just in time!',
    'Nora just brought me your letter.',
    'Come a little closer to the fire.',
    'Can you tell me what you drew here,',
    'right beside the star?',
  ],
};
// Switching dubs preserves the current sentence rather than the old timestamp.
export function sentenceStart(source, destination, seconds) {
  if (seconds >= source.seconds) return destination.seconds;
  return destination.cues[partAt(source, seconds)];
}
export function partAt(take, sec) {
  let part = 0;
  while (part < take.cues.length - 2 && take.cues[part + 1] <= sec) part++;
  return part;
}
