// Syntax highlighting on a light background, in dark versions of the topic pastels (the pastels are too faint for text).
import type { ThemeRegistration } from 'shiki';

const BACKGROUND = '#f6f7f7'; // same as .content pre in global.css
const INK = '#0e0f11';
const GREY = '#62676d';
const GREEN = '#1a6b35';
const PURPLE = '#6a3db8';
const BLUE = '#1b54ad';
const RED = '#b5351c';
const OCHRE = '#805600';
const TEAL = '#0b6670';

const token = (foreground: string, scope: string[]) => ({ scope, settings: { foreground } });

export const codeTheme: ThemeRegistration = {
  name: 'pastel',
  type: 'light',
  colors: { 'editor.background': BACKGROUND, 'editor.foreground': INK },
  tokenColors: [
    token(GREY, ['comment', 'punctuation.definition.comment']),
    token(GREEN, ['string', 'punctuation.definition.string', 'markup.inline.raw']),
    token(PURPLE, ['keyword', 'storage', 'keyword.operator.logical', 'variable.language']),
    token(INK, ['keyword.operator', 'punctuation', 'meta.brace']),
    token(BLUE, ['entity.name.function', 'support.function', 'meta.function-call.generic', 'entity.name.command']),
    token(RED, ['constant.numeric', 'constant.language', 'constant.character', 'constant.other.option']),
    token(OCHRE, ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.name.tag', 'variable.other.normal.shell', 'punctuation.definition.variable']),
    token(TEAL, ['variable.parameter', 'support.variable', 'entity.other.attribute-name', 'meta.interpolation', 'constant.other.placeholder']),
  ],
};
