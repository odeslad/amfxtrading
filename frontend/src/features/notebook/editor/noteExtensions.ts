import type { Extensions } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Markdown } from '@tiptap/markdown';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Placeholder } from '@tiptap/extensions';
import { isAllowedLink } from './noteLinks';
import { OverlapTags } from './overlapTags';
import { TextColorMark } from './textColor';

export const HEADING_LEVEL = 2;

export const noteExtensions = (placeholder: string): Extensions => [
  StarterKit.configure({
    underline: false,
    trailingNode: false,
    link: { openOnClick: false, defaultProtocol: 'https', isAllowedUri: isAllowedLink },
  }),
  TextColorMark,
  OverlapTags,
  TaskList,
  TaskItem.configure({ nested: true }),
  Placeholder.configure({ placeholder }),
  Markdown.configure({ markedOptions: { breaks: true, gfm: true } }),
];
