// Theme for the giscus comments. They run in an iframe on giscus.app, which loads this file from
// the live site, so it can't use global.css: keep the two in step by hand.
import sans from '../assets/fonts/OverusedGrotesk-latin.woff2?url';
import mono from '../assets/fonts/CommitMono-latin.woff2?url';

const INK = '#0e0f11';
const INK_2 = '#5a5e63';
const RULE = '#c3c6c9';
const DESK = '#e9eaeb';
const TINT = '#f8e5a4';
const CODE = '#f6f7f7';

const css = `
@font-face { font-family: 'Overused Grotesk'; src: url('${sans}') format('woff2'); font-weight: 300 900; font-display: swap; }
@font-face { font-family: 'Commit Mono'; src: url('${mono}') format('woff2'); font-weight: 200 700; font-display: swap; }

main {
  --box: 1.5px solid ${INK};
  --drop: 2px 2px 0 #c6c9cc;
  --mono: 'Commit Mono', ui-monospace, Menlo, Consolas, monospace;
  --font-family-monospace: var(--mono);
  --color-fg-default: ${INK};
  --color-fg-muted: ${INK_2};
  --color-fg-subtle: ${INK_2};
  --color-canvas-default: #fff;
  --color-canvas-overlay: #fff;
  --color-canvas-inset: #fff;
  --color-canvas-subtle: ${DESK};
  --color-border-default: ${RULE};
  --color-border-muted: ${RULE};
  --color-neutral-muted: ${DESK};
  --color-accent-fg: ${INK};
  --color-accent-emphasis: ${INK};
  --color-accent-muted: ${RULE};
  --color-accent-subtle: ${TINT};
  --color-success-fg: #1a6b35;
  --color-attention-fg: #805600;
  --color-attention-muted: ${RULE};
  --color-attention-subtle: ${TINT};
  --color-danger-fg: #b5351c;
  --color-danger-muted: ${RULE};
  --color-danger-subtle: #f9c9bf;
  --color-social-reaction-bg-hover: ${TINT};
  --color-social-reaction-bg-reacted-hover: ${TINT};
  --color-prettylights-syntax-comment: #62676d;
  --color-prettylights-syntax-constant: #b5351c;
  --color-prettylights-syntax-entity: #1b54ad;
  --color-prettylights-syntax-entity-tag: #805600;
  --color-prettylights-syntax-keyword: #6a3db8;
  --color-prettylights-syntax-string: #1a6b35;
  --color-prettylights-syntax-variable: #0b6670;
  padding: 0 2px 3px 0; /* room for the shadows */
  font: 400 15px/22px 'Overused Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif;
  color: ${INK};
}
#__next main * { border-radius: 0 !important; }
main em { font-style: normal; }
main a:hover { color: ${INK}; }

/* Buttons */
main .btn { padding: 2px 14px 3px; font: inherit; font-size: 14.5px; line-height: 20px; color: ${INK}; background: #fff; border: var(--box); box-shadow: var(--drop); transition: none; }
main .btn:hover, main .BtnGroup-item .btn:hover, main .BtnGroup-item--selected .btn, main .BtnGroup-item.BtnGroup-item--selected .btn:hover, main .btn-primary { color: ${INK}; background: ${TINT}; border-color: ${INK}; }
main .btn-primary:hover { color: #fff; background: ${INK}; }
main .btn:active { translate: 2px 2px; box-shadow: none; }
main .btn:disabled { color: ${INK_2}; background: ${DESK}; border-color: ${INK_2}; box-shadow: none; translate: none; cursor: not-allowed; }
main .btn .octicon { color: inherit !important; }
main .BtnGroup { gap: 10px; background: none; }
main .BtnGroup-item, main .BtnGroup-item.BtnGroup-item--selected { padding: 0; border: 0; background: none; }
main .BtnGroup-item .btn { border: var(--box); box-shadow: var(--drop); }
main .BtnGroup-item .btn:active { box-shadow: none; }

/* Headings: reactions, then the comment count on a dotted rule */
main .gsc-main { gap: 20px; }
main .gsc-reactions { flex-direction: row; align-items: center; justify-content: flex-start; gap: 12px; }
main .gsc-reactions > div { flex: none !important; margin: 0 !important; }
main .gsc-reactions-count, main .gsc-comments-count { font-size: 16px; font-weight: 700; }
main .gsc-reactions-count a, main .gsc-comments-count a { text-decoration: none; }
main .gsc-comments { gap: 16px; }
main .gsc-header { padding-bottom: 9px; border-bottom: 1px dotted #70757a; }
main .gsc-left-header { justify-content: flex-start; }
main .gsc-left-header em { font: 400 12.5px/20px var(--mono); }

/* Comments: same box as the site's code blocks, with name and date in a grey bar */
main .gsc-timeline { gap: 14px; }
main .gsc-comment { font-size: 15px; line-height: 22px; }
main .gsc-comment > div { border: var(--box); box-shadow: var(--drop); }
main .gsc-comment-header { padding: 4px 12px; background: ${DESK}; border-bottom: 1px solid ${RULE}; }
main .gsc-comment-author > a:last-of-type:not(:first-child) { margin-left: auto; }
main .gsc-comment-author img { width: 22px; height: 22px; margin-right: 8px; border: 1px solid ${INK}; }
main time { font: 400 12.5px/20px var(--mono); }
main .gsc-comment-author a, main .gsc-reply-author a { text-decoration: none; }
main .gsc-comment-author a:hover, main .gsc-reply-author a:hover { text-decoration: underline; }
main .gsc-comment-content { padding: 10px 12px; font-size: 15px; line-height: 22px; }
main .gsc-comment-footer { margin-bottom: 10px; }
main .gsc-comment-reactions { margin-left: 12px; }
main .gsc-comment-replies-count { margin-right: 12px; }
main .gsc-comment-replies-count span { font: 400 12.5px/20px var(--mono); }
main .gsc-replies { background: none; border-top: 1px dotted #70757a; }
main .gsc-tl-line { width: 1px; }

/* Reactions */
main .gsc-social-reaction-summary-item { font: 400 12.5px/20px var(--mono); color: ${INK}; background: #fff; border: 1px solid ${RULE}; }
main .gsc-social-reaction-summary-item.has-reacted { background: ${TINT}; border-color: ${INK}; }
main .gsc-upvote-button:disabled { padding: 0 6px; border: 1px solid ${RULE}; }
main .gsc-reactions-button:hover { background: ${TINT}; }
main .gsc-reactions-popover { border: var(--box); box-shadow: var(--drop); }

/* Write box */
main .gsc-comment-box { font-size: 14.5px; line-height: 20px; }
main .gsc-comment-box:not(.gsc-comment-box-is-reply) { border: var(--box); box-shadow: var(--drop); }
main .gsc-comment-box-tabs { background: ${DESK}; border-bottom: 1px solid ${RULE}; }
main .gsc-comment-box-tabs > div:first-child { margin: 0 0 -1px !important; }
main .gsc-comment-box-tabs button.border { margin: 0 !important; padding: 4px 14px 5px !important; border: 0 !important; border-right: 1px solid ${RULE} !important; }
main .gsc-comment-box-tabs button.border:hover { background: ${TINT}; }
main .gsc-comment-box-md-toolbar { margin-top: 0; }
main .gsc-comment-box-main { margin: 12px 12px 0; }
main .gsc-comment-box-textarea, main .gsc-comment-box-textarea-extras { background: #fff; border-color: ${INK}; }
main .gsc-comment-box-textarea { padding: 8px 10px; font: inherit; border-bottom: 0; }
main .gsc-comment-box-textarea:focus { border-color: ${INK}; }
main .gsc-comment-box-textarea::placeholder { color: ${INK_2}; }
main .gsc-comment-box-textarea-extras { padding: 4px 8px; }
main .gsc-comment-box-write:focus-within { box-shadow: 0 0 0 1px ${INK}; }
main .gsc-comment-box-bottom { margin: 12px; }

/* Text inside comments */
main .markdown code { font-family: var(--mono); font-size: 0.86em; }
main .markdown pre, main .markdown .highlight pre { padding: 10px 12px; font: 400 13px/18px var(--mono); background: ${CODE}; border: var(--box); }
main .markdown a:hover { background: ${TINT}; }

main .gsc-loading-image { background-image: url(https://github.githubassets.com/images/mona-loading-default.gif); }
`;

export const GET = () => new Response(css, { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
