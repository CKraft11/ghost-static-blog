// Syntax highlighting in the topic pastels, on a dark background so they stay readable.
import type { ThemeRegistration } from 'shiki';
import { SPARE_COLORS, TOPIC_COLORS as C } from '../site.config';

const token = (foreground: string, scope: string[]) => ({ scope, settings: { foreground } });

export const codeTheme: ThemeRegistration = {
  name: 'pastel',
  type: 'dark',
  colors: { 'editor.background': '#1a1c20', 'editor.foreground': '#eceef1' },
  tokenColors: [
    token('#9ba1a9', ['comment', 'punctuation.definition.comment']),
    token(C['solar-car'], ['string', 'punctuation.definition.string', 'markup.inline.raw']),
    token(C.robotics, ['keyword', 'storage', 'keyword.operator.logical', 'variable.language']),
    token('#eceef1', ['keyword.operator', 'punctuation', 'meta.brace']),
    token(C.coding, ['entity.name.function', 'support.function', 'meta.function-call.generic', 'entity.name.command']),
    token(C.motors, ['constant.numeric', 'constant.language', 'constant.character', 'constant.other.option']),
    token(C.build, ['entity.name.type', 'entity.name.class', 'support.type', 'support.class', 'entity.name.tag', 'variable.other.normal.shell', 'punctuation.definition.variable']),
    token(SPARE_COLORS[0], ['variable.parameter', 'support.variable', 'entity.other.attribute-name', 'meta.interpolation', 'constant.other.placeholder']),
  ],
};
