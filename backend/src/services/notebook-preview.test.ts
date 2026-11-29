import { describe, expect, it } from 'vitest';
import { previewOf } from './notebook-preview';

const preview = (text: string): string => previewOf(text, 200);

describe('previewOf', () => {
  it('removes block marks', () => {
    expect(preview('# Title\n\n- a\n  - b\n\n1. c\n\n- [ ] d\n- [x] e\n\n> f')).toBe('Title\na\nb\nc\nd\ne\nf');
  });

  it('removes emphasis and link addresses', () => {
    expect(preview('**bold** *it* ***both*** ~~old~~ [site](https://a.com/x "t")')).toBe('bold it both old site');
  });

  it('restores escaped characters and entities', () => {
    expect(preview('2 \\* 3 \\* 4 &lt; 5 &amp; snake\\_case\\_x')).toBe('2 * 3 * 4 < 5 & snake_case_x');
    expect(preview('\\- not a list')).toBe('- not a list');
    expect(preview('&amp;lt;')).toBe('&lt;');
  });

  it('removes the colour marks of the palette', () => {
    expect(preview('- {green}TP{/}, **{red}no** close{/}')).toBe('TP, no close');
    expect(preview('{gold}**bold**{/} {blue}one  \ntwo{/}')).toBe('bold one\ntwo');
  });

  it('removes the tags of crossing formats and keeps typed ones', () => {
    expect(preview('**one *two*** <em>three</em> &lt;em&gt;')).toBe('one two three <em>');
  });

  it('keeps text that only looks like a colour mark', () => {
    const texts = ['{pink}a{/}', '{green} alone', 'end {/}', '{green}{/}', '{green}a\nb'];
    for (const text of texts) expect(preview(text)).toBe(text);
    expect(preview('\\{green}a{/}')).toBe('{green}a{/}');
    expect(preview('{green}a\n\nb{/}')).toBe('{green}a\nb{/}');
  });

  it('leaves an old plain note as it is', () => {
    const note = 'EURUSD long 2 * 3\n• Exit. At TP\n-18.83 on FTMO\nsnake_case_x #1';
    expect(preview(note)).toBe(note);
  });

  it('drops hard breaks and blank lines', () => {
    expect(preview('one  \ntwo\n\n\n\nthree')).toBe('one\ntwo\nthree');
  });

  it('cuts after removing the marks', () => {
    expect(previewOf('**abcdef**', 3)).toBe('abc');
    expect(previewOf('', 3)).toBe('');
  });
});
