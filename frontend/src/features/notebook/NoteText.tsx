import { Fragment, useMemo, type ReactNode } from 'react';
import type { Token, Tokens } from 'marked';
import { childrenOf, decodeEntities, noteLines, noteTokens } from './noteTokens';
import styles from './NoteText.module.css';

interface NoteTextProps {
  text: string;
}

const MONTH_LINES = 3;

const renderAll = (tokens: Token[]): ReactNode => tokens.map((token, index) => <Fragment key={index}>{renderToken(token)}</Fragment>);

function renderItem(item: Tokens.ListItem): ReactNode {
  const content = renderAll(item.tokens.filter((token) => token.type !== 'checkbox'));
  if (!item.task) return content;
  return (
    <>
      <span
        className={`${styles.box} ${item.checked ? styles.boxChecked : ''}`}
        role="img"
        aria-label={item.checked ? 'Done' : 'Not done'}
      />
      <div className={item.checked ? styles.done : undefined}>{content}</div>
    </>
  );
}

function renderList(list: Tokens.List): ReactNode {
  const items = list.items.map((item, index) => (
    <li key={index} className={item.task ? styles.task : undefined}>{renderItem(item)}</li>
  ));
  return list.ordered ? <ol start={Number(list.start) || 1}>{items}</ol> : <ul>{items}</ul>;
}

function renderPlain(token: Token): ReactNode {
  const children = childrenOf(token);
  if (children.length > 0) return renderAll(children);
  return decodeEntities('text' in token ? String(token.text) : token.raw);
}

function renderToken(token: Token): ReactNode {
  const content = () => renderAll(childrenOf(token));
  switch (token.type) {
    case 'space': return null;
    case 'br': return <br />;
    case 'hr': return <hr />;
    case 'heading': return <div className={styles.heading}>{content()}</div>;
    case 'paragraph': return <p>{content()}</p>;
    case 'list': return renderList(token as Tokens.List);
    case 'blockquote': return <blockquote>{content()}</blockquote>;
    case 'code': return <pre>{renderPlain(token)}</pre>;
    case 'codespan': return <code>{renderPlain(token)}</code>;
    case 'strong': return <strong>{content()}</strong>;
    case 'em': return <em>{content()}</em>;
    case 'del': return <del>{content()}</del>;
    case 'link': return <span className={styles.link}>{content()}</span>;
    case 'textColor': return <span data-text-color={String(token.color)}>{content()}</span>;
    case 'overlapTags': return token.tag === 'em' ? <em>{content()}</em> : <strong>{content()}</strong>;
    default: return renderPlain(token);
  }
}

export function NoteText({ text }: NoteTextProps) {
  const tokens = useMemo(() => noteTokens(text), [text]);
  return <div className={styles.note}>{renderAll(tokens)}</div>;
}

export function NoteLines({ text }: NoteTextProps) {
  const lines = useMemo(() => noteLines(noteTokens(text)).slice(0, MONTH_LINES), [text]);
  return (
    <span className={`${styles.note} ${styles.lines}`}>
      {lines.map((line, index) => (
        <Fragment key={index}>
          {index > 0 && <br />}
          {renderAll(line)}
        </Fragment>
      ))}
    </span>
  );
}
