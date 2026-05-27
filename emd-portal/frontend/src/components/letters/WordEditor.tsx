import { useEditor, EditorContent } from '@tiptap/react';
import { Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { Underline } from '@tiptap/extension-underline';
import { TextAlign } from '@tiptap/extension-text-align';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { Highlight } from '@tiptap/extension-highlight';
import { FontFamily } from '@tiptap/extension-font-family';
import { TableKit } from '@tiptap/extension-table';
import { Image } from '@tiptap/extension-image';
import { Link } from '@tiptap/extension-link';
import { CellSelection, mergeCells as pmMergeCells, selectedRect } from '@tiptap/pm/tables';
import { useCallback, useEffect, useRef, useState } from 'react';
import { TableResizing } from './TableResizing';
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Table2, Link as LinkIcon,
  Undo, Redo, Minus, ChevronDown, Menu, X
} from 'lucide-react';

interface WordEditorProps {
  content: string;
  onChange: (html: string) => void;
  editable?: boolean;
}

const LINE_HEIGHTS = [
  { label: '1.0', value: '1' },
  { label: '1.15', value: '1.15' },
  { label: '1.5', value: '1.5' },
  { label: '2.0', value: '2' },
];
const FONT_SIZE_OPTIONS = ['11px','12px','13px','14px','15px','16px','17px','18px','20px','22px'];
const A4_PAGE_WIDTH_PX = 794;
const A4_PAGE_HEIGHT_PX = 1122;
const EDITOR_CONTENT_LEFT_PX = 56;
const EDITOR_CONTENT_WIDTH_PX = 682;
const EDITOR_CONTENT_HEIGHT_PX = 850;
const EDITOR_FIRST_PAGE_CONTENT_TOP_PX = 176;
const EDITOR_OTHER_PAGE_CONTENT_TOP_PX = 56;
const EDITOR_FIRST_PAGE_BODY_SPACER_PX = EDITOR_FIRST_PAGE_CONTENT_TOP_PX - 56;

const getEditorContentZoneTop = (pageIndex: number) => (
  pageIndex === 0
    ? EDITOR_FIRST_PAGE_CONTENT_TOP_PX
    : (pageIndex * A4_PAGE_HEIGHT_PX) + EDITOR_OTHER_PAGE_CONTENT_TOP_PX
);

const getEditorContentZoneBottom = (pageIndex: number) => getEditorContentZoneTop(pageIndex) + EDITOR_CONTENT_HEIGHT_PX;

const LineHeight = Extension.create({
  name: 'lineHeight',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading', 'listItem'],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.lineHeight || null,
            renderHTML: (attributes: { lineHeight?: string | null }) => {
              if (!attributes.lineHeight) {
                return {};
              }

              return {
                style: `line-height: ${attributes.lineHeight}`,
              };
            },
          },
        },
      },
    ];
  },
});

// Extends textStyle mark to carry font-size as an inline CSS property
const FontSize = Extension.create({
  name: 'fontSize',

  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element: HTMLElement) => element.style.fontSize || null,
            renderHTML: (attributes: { fontSize?: string | null }) => {
              if (!attributes.fontSize) return {};
              return { style: `font-size: ${attributes.fontSize}` };
            },
          },
        },
      },
    ];
  },
});

const normalizeEditorHtml = (rawHtml: string) => {
  if (!rawHtml) return rawHtml;
  return rawHtml;
};

const extractCssPropertyValue = (styleStr: string, property: string): string | undefined => {
  const regex = new RegExp(`${property}\\s*:\\s*([^;]+)`, 'i');
  const match = styleStr.match(regex);
  return match?.[1]?.trim();
};

const normalizeCssLength = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const trimmed = String(value).trim();
  if (!trimmed) return undefined;
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return `${trimmed}px`;
  return trimmed;
};

// Extract font-family and font-size from style string
const extractFontProperties = (styleStr: string): { fontFamily?: string; fontSize?: string } => {
  const fontFamilyMatch = styleStr.match(/font-family\s*:\s*([^;]+)/i);
  const fontSizeMatch = styleStr.match(/font-size\s*:\s*([^;]+)/i);
  
  return {
    fontFamily: fontFamilyMatch ? fontFamilyMatch[1].trim() : undefined,
    fontSize: fontSizeMatch ? fontSizeMatch[1].trim() : undefined,
  };
};

const sanitizePastedHtml = (rawHtml: string) => {
  if (!rawHtml) return rawHtml;

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const allowedTags = new Set([
    'p', 'br', 'div', 'ul', 'ol', 'li', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'colgroup', 'col',
    'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'span', 'font', 'a'
  ]);

  const allowedAttributesByTag: Record<string, string[]> = {
    table: ['width', 'height', 'border', 'cellpadding', 'cellspacing', 'align', 'valign', 'bgcolor'],
    thead: ['align', 'valign'],
    tbody: ['align', 'valign'],
    tfoot: ['align', 'valign'],
    tr: ['height', 'align', 'valign', 'bgcolor'],
    td: ['width', 'height', 'colspan', 'rowspan', 'align', 'valign', 'bgcolor'],
    th: ['width', 'height', 'colspan', 'rowspan', 'align', 'valign', 'bgcolor'],
    colgroup: ['span', 'width'],
    col: ['span', 'width'],
  };

  const blockLikeTags = new Set(['p', 'div', 'li', 'td', 'th']);

  const cleanNode = (node: Node, targetDoc: Document, inheritedFont?: { fontFamily?: string; fontSize?: string }): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent || '';
      return targetDoc.createTextNode(text.replace(/\u00a0/g, ' '));
    }

    if (node.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }

    const element = node as HTMLElement;
    const tag = element.tagName.toLowerCase();

    if (!allowedTags.has(tag)) {
      const fragment = targetDoc.createDocumentFragment();
      Array.from(element.childNodes).forEach((child) => {
        const cleanedChild = cleanNode(child, targetDoc, inheritedFont);
        if (cleanedChild) fragment.appendChild(cleanedChild);
      });
      return fragment;
    }

    const cleanElement = targetDoc.createElement(tag);

    const style = element.getAttribute('style') || '';
    
    // Extract and preserve font properties, apply defaults if missing
    const extracted = extractFontProperties(style);
    const fontFamily = extracted.fontFamily || inheritedFont?.fontFamily;
    const fontSize = extracted.fontSize || inheritedFont?.fontSize;
    
    let cleanedStyle = style
      .replace(/\s*font-family\s*:[^;"']+;?/gi, '')
      .replace(/\s*font-size\s*:[^;"']+;?/gi, '')
      .replace(/;\s*;/g, ';')
      .trim();
    
    // Apply font properties (with defaults if not inherited)
    const newFontFamily = fontFamily || 'Arial, sans-serif';
    const newFontSize = fontSize || '11px';
    const fontProps = `font-family: ${newFontFamily}; font-size: ${newFontSize};`;
    
    cleanedStyle = cleanedStyle ? `${fontProps} ${cleanedStyle}` : fontProps;
    
    if (cleanedStyle) {
      cleanElement.setAttribute('style', cleanedStyle.endsWith(';') ? cleanedStyle : `${cleanedStyle};`);
    }

    const allowedAttrs = allowedAttributesByTag[tag] || [];
    allowedAttrs.forEach((attr) => {
      const value = element.getAttribute(attr);
      if (value && value.trim()) {
        cleanElement.setAttribute(attr, value.trim());
      }
    });

    // Pass font properties down to children
    const childFont = { fontFamily: newFontFamily, fontSize: newFontSize };

    if (tag === 'a') {
      const href = element.getAttribute('href') || '';
      if (/^(https?:|mailto:|tel:|\/)/i.test(href)) {
        cleanElement.setAttribute('href', href);
      }
      if (element.getAttribute('target') === '_blank') {
        cleanElement.setAttribute('target', '_blank');
        cleanElement.setAttribute('rel', 'noopener noreferrer');
      }
    }

    // Preserve table dimensions from both HTML attributes and inline styles
    if (tag === 'table') {
      const tableWidth = normalizeCssLength(element.getAttribute('width') || extractCssPropertyValue(style, 'width'));
      const tableHeight = normalizeCssLength(element.getAttribute('height') || extractCssPropertyValue(style, 'height'));
      if (tableWidth) {
        cleanElement.setAttribute('data-table-width', tableWidth);
        cleanElement.setAttribute('width', tableWidth);
      }
      if (tableHeight) {
        cleanElement.setAttribute('data-table-height', tableHeight);
        cleanElement.setAttribute('height', tableHeight);
      }
    }

    if (tag === 'col') {
      const colWidth = normalizeCssLength(element.getAttribute('width') || extractCssPropertyValue(style, 'width'));
      if (colWidth) {
        cleanElement.setAttribute('data-col-width', colWidth);
        cleanElement.setAttribute('width', colWidth);
      }
    }

    if (tag === 'tr') {
      const rowHeight = normalizeCssLength(element.getAttribute('height') || extractCssPropertyValue(style, 'height'));
      if (rowHeight) {
        cleanElement.setAttribute('data-row-height', rowHeight);
        cleanElement.setAttribute('height', rowHeight);
      }
    }

    if (tag === 'td' || tag === 'th') {
      const colWidth = normalizeCssLength(element.getAttribute('width') || extractCssPropertyValue(style, 'width'));
      const rowHeight = normalizeCssLength(element.getAttribute('height') || extractCssPropertyValue(style, 'height'));
      if (colWidth) {
        cleanElement.setAttribute('data-col-width', colWidth);
        cleanElement.setAttribute('width', colWidth);
      }
      if (rowHeight) {
        cleanElement.setAttribute('data-row-height', rowHeight);
        cleanElement.setAttribute('height', rowHeight);
      }
    }

    Array.from(element.childNodes).forEach((child) => {
      const cleanedChild = cleanNode(child, targetDoc, childFont);
      if (cleanedChild) {
        cleanElement.appendChild(cleanedChild);
      }
    });

    if (blockLikeTags.has(tag)) {
      const textContent = cleanElement.textContent?.replace(/\s+/g, ' ').trim() || '';
      const hasStructuredChildren = cleanElement.querySelector('table, ul, ol, li, p, div, br');
      if (!textContent && !hasStructuredChildren) {
        if (tag === 'td' || tag === 'th' || tag === 'p' || tag === 'div' || tag === 'li') {
          cleanElement.appendChild(targetDoc.createElement('br'));
        } else {
          return null;
        }
      }
    }

    return cleanElement;
  };

  const cleanDoc = document.implementation.createHTMLDocument('clean-paste');
  const fragment = cleanDoc.createDocumentFragment();

  Array.from(doc.body.childNodes).forEach((child) => {
    const cleanedChild = cleanNode(child, cleanDoc, undefined);
    if (cleanedChild) {
      fragment.appendChild(cleanedChild);
    }
  });

  const container = cleanDoc.createElement('div');
  container.appendChild(fragment);

  return normalizeEditorHtml(container.innerHTML);
};

function ToolbarDivider() {
  return <div className="w-px h-6 bg-gray-300 mx-1" />;
}

function ToolbarBtn({
  onClick, active, disabled, title, children
}: { onClick: () => void; active?: boolean; disabled?: boolean; title: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={`p-1.5 rounded text-sm transition-colors disabled:opacity-40 ${
        active
          ? 'bg-violet-100 text-violet-800 border border-violet-300'
          : 'text-gray-700 hover:bg-gray-100 border border-transparent'
      }`}
    >
      {children}
    </button>
  );
}

export function WordEditor({ content, onChange, editable = true }: WordEditorProps) {
  const isSettingContent = useRef(false);
  const editorViewportRef = useRef<HTMLDivElement | null>(null);
  const paginationFrameRef = useRef<number | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [editorScale, setEditorScale] = useState(1);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const [editorViewportHeight, setEditorViewportHeight] = useState(620);

  const handleResizeComplete = useCallback((html: string) => {
    const normalized = normalizeEditorHtml(html || '');
    if (!normalized) return;
    onChange(normalized);
  }, [onChange]);

  const refreshEstimatedPageCount = useCallback((targetEditor: any) => {
    if (!targetEditor?.view?.dom) {
      setPageCount(1);
      return;
    }
    const contentHeight = Math.max(A4_PAGE_HEIGHT_PX, targetEditor.view.dom.scrollHeight || 0);
    const estimatedPages = Math.max(1, Math.ceil(contentHeight / A4_PAGE_HEIGHT_PX));
    setPageCount(estimatedPages);
  }, []);

  const applyPageAwareBlockLayout = useCallback((targetEditor: any) => {
    const editorDom = targetEditor?.view?.dom as HTMLElement | undefined;
    if (!editorDom) return;

    const blocks = Array.from(editorDom.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
    if (!blocks.length) {
      refreshEstimatedPageCount(targetEditor);
      return;
    }

    blocks.forEach((block) => {
      if (!block.dataset.originalInlineMarginTop) {
        block.dataset.originalInlineMarginTop = block.style.marginTop || '';
      }
      block.style.marginTop = block.dataset.originalInlineMarginTop || '';
    });

    let currentPageIndex = 0;

    blocks.forEach((block) => {
      let blockTop = block.offsetTop;
      let blockHeight = block.offsetHeight;

      while (blockTop > getEditorContentZoneBottom(currentPageIndex)) {
        currentPageIndex += 1;
      }

      const currentZoneTop = getEditorContentZoneTop(currentPageIndex);
      const currentZoneBottom = getEditorContentZoneBottom(currentPageIndex);
      let extraMarginTop = 0;

      if (blockTop < currentZoneTop) {
        extraMarginTop += currentZoneTop - blockTop;
        block.style.marginTop = `calc(${block.dataset.originalInlineMarginTop || '0px'} + ${extraMarginTop}px)`;
        blockTop = block.offsetTop;
        blockHeight = block.offsetHeight;
      }

      if (blockHeight <= EDITOR_CONTENT_HEIGHT_PX && blockTop + blockHeight > currentZoneBottom) {
        currentPageIndex += 1;
        const nextZoneTop = getEditorContentZoneTop(currentPageIndex);
        extraMarginTop += nextZoneTop - blockTop;
        block.style.marginTop = `calc(${block.dataset.originalInlineMarginTop || '0px'} + ${extraMarginTop}px)`;
      }
    });

    refreshEstimatedPageCount(targetEditor);
  }, [refreshEstimatedPageCount]);

  const schedulePageAwareBlockLayout = useCallback((targetEditor: any) => {
    if (typeof window === 'undefined') return;
    if (paginationFrameRef.current !== null) {
      window.cancelAnimationFrame(paginationFrameRef.current);
    }
    paginationFrameRef.current = window.requestAnimationFrame(() => {
      paginationFrameRef.current = null;
      applyPageAwareBlockLayout(targetEditor);
    });
  }, [applyPageAwareBlockLayout]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4, 5, 6] },
        underline: false, // provided separately below to avoid duplicate extension warning (TipTap v3)
        link: false,      // provided separately below to avoid duplicate extension warning (TipTap v3)
      }),
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      LineHeight,
      FontSize,
      TableKit.configure({ table: { resizable: true } }),
      Image.configure({ inline: false, allowBase64: true }),
      Link.configure({ openOnClick: false }),
      TableResizing.configure({
        onResizeComplete: handleResizeComplete,
      }),
    ],
    content,
    editable,
    editorProps: {
      attributes: {
        class: 'tiptap-editor focus:outline-none max-w-none font-[Arial] text-[11pt] leading-normal px-14 py-14 [&_p]:my-1 [&_p:empty]:min-h-[1em] [&_div:empty]:min-h-[1em] [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:my-1 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:my-1 [&_li]:my-0.5 [&_table]:w-auto [&_table]:max-w-full [&_table]:table-auto [&_table]:border-collapse [&_table]:my-1 [&_th]:border [&_th]:border-gray-400 [&_th]:bg-gray-100 [&_th]:p-[0.1rem] [&_th]:relative [&_th]:group [&_td]:border [&_td]:border-gray-400 [&_td]:p-[0.1rem] [&_td]:relative [&_td]:group',
        style: 'font-family: Arial, sans-serif; font-size: 11pt; line-height: 1;',
      },
      // Remove pasted local formatting while preserving table structure and borders
      transformPastedHTML(html) {
        return sanitizePastedHtml(html);
      },
      transformPastedText(text) {
        return text.replace(/\r\n/g, '\n');
      },
    },
    onUpdate({ editor }) {
      refreshEstimatedPageCount(editor);
      if (!isSettingContent.current) {
        onChange(normalizeEditorHtml(editor.getHTML()));
      }
    },
  });

  // Sync external content changes (e.g. loading from DB) without losing cursor
  useEffect(() => {
    if (!editor) return;
    const currentHtml = editor.getHTML();
    const normalizedIncoming = normalizeEditorHtml(content || '');
    const normalizedCurrent = normalizeEditorHtml(currentHtml);
    if (normalizedIncoming && normalizedIncoming !== normalizedCurrent) {
      isSettingContent.current = true;
      editor.commands.setContent(normalizedIncoming);
      isSettingContent.current = false;

      // Restore column widths and row heights from data attributes
      setTimeout(() => {
        const editorElement = document.querySelector('.tiptap');
        if (editorElement) {
          const tables = editorElement.querySelectorAll('table');
          tables.forEach((table) => {
            const htmlTable = table as HTMLElement;
            if (htmlTable.dataset.tableWidth) {
              const width = htmlTable.dataset.tableWidth;
              htmlTable.style.width = width;
              htmlTable.style.maxWidth = width;
            }
            if (htmlTable.dataset.tableHeight) {
              const height = htmlTable.dataset.tableHeight;
              htmlTable.style.height = height;
              htmlTable.style.minHeight = height;
            }

            const colElements = table.querySelectorAll('col');
            colElements.forEach((col) => {
              const htmlCol = col as HTMLElement;
              if (htmlCol.dataset.colWidth) {
                const width = htmlCol.dataset.colWidth;
                htmlCol.style.width = width;
                htmlCol.setAttribute('width', width);
              }
            });

            const rows = table.querySelectorAll('tr');
            rows.forEach((row) => {
              const htmlRow = row as HTMLElement;
              if (htmlRow.dataset.rowHeight) {
                const rowHeight = htmlRow.dataset.rowHeight;
                htmlRow.style.height = rowHeight;
                htmlRow.style.minHeight = rowHeight;
              }

              const cells = row.querySelectorAll('td, th');
              cells.forEach((cell) => {
                const htmlCell = cell as HTMLElement;
                if (htmlCell.dataset.colWidth) {
                  const width = htmlCell.dataset.colWidth;
                  htmlCell.style.width = width;
                  htmlCell.style.minWidth = width;
                  htmlCell.style.maxWidth = width;
                }
                if (htmlCell.dataset.rowHeight) {
                  const height = htmlCell.dataset.rowHeight;
                  htmlRow.style.height = height;
                  htmlRow.style.minHeight = height;
                }
              });
            });
          });
        }
      }, 50);
    }
    schedulePageAwareBlockLayout(editor);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, editor, schedulePageAwareBlockLayout]);

  useEffect(() => {
    if (editor) editor.setEditable(editable);
  }, [editor, editable]);

  useEffect(() => {
    if (!editor?.view?.dom) return;

    refreshEstimatedPageCount(editor);
    schedulePageAwareBlockLayout(editor);

    const observer = new ResizeObserver(() => {
      schedulePageAwareBlockLayout(editor);
    });
    observer.observe(editor.view.dom);

    return () => observer.disconnect();
  }, [editor, refreshEstimatedPageCount, schedulePageAwareBlockLayout]);

  useEffect(() => {
    if (!editor) return;

    const handleEditorUpdate = () => {
      schedulePageAwareBlockLayout(editor);
    };

    editor.on('update', handleEditorUpdate);
    schedulePageAwareBlockLayout(editor);

    return () => {
      editor.off('update', handleEditorUpdate);
      if (paginationFrameRef.current !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(paginationFrameRef.current);
        paginationFrameRef.current = null;
      }
    };
  }, [editor, schedulePageAwareBlockLayout]);

  useEffect(() => {
    const updateViewportHeight = () => {
      const nextHeight = Math.max(460, window.innerHeight - 255);
      setEditorViewportHeight(nextHeight);
    };

    updateViewportHeight();
    window.addEventListener('resize', updateViewportHeight);
    return () => window.removeEventListener('resize', updateViewportHeight);
  }, []);

  useEffect(() => {
    const container = editorViewportRef.current;
    if (!container) return;

    const updateScale = () => {
      const widthPadding = 28;
      const heightPadding = 24;
      const availableWidth = Math.max(0, container.clientWidth - widthPadding);
      const availableHeight = Math.max(0, container.clientHeight - heightPadding);

      if (!availableWidth || !availableHeight) {
        setEditorScale(1);
        return;
      }

      const widthScale = availableWidth / A4_PAGE_WIDTH_PX;
      const heightScale = availableHeight / A4_PAGE_HEIGHT_PX;
      const nextScale = Math.min(1, widthScale, heightScale);
      setEditorScale(Math.max(0.55, nextScale));
    };

    updateScale();

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScale) : null;
    observer?.observe(container);
    window.addEventListener('resize', updateScale);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [pageCount, editorViewportHeight]);

  if (!editor) return null;

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const setLineHeight = (lineHeight: string) => {
    const nextValue = lineHeight === '1' ? null : lineHeight;
    ['paragraph', 'heading', 'listItem'].forEach((type) => {
      editor.chain().focus().updateAttributes(type, { lineHeight: nextValue }).run();
    });
  };

  const setFontSize = (fontSize: string) => {
    editor.chain().focus().setMark('textStyle', { fontSize }).run();
  };

  const currentLineHeight = (
    editor.getAttributes('paragraph')?.lineHeight
    || editor.getAttributes('heading')?.lineHeight
    || editor.getAttributes('listItem')?.lineHeight
    || '1'
  );

  const currentFontSize = (() => {
    const activeFontSize = String(editor.getAttributes('textStyle')?.fontSize || '').trim();
    if (FONT_SIZE_OPTIONS.includes(activeFontSize)) {
      return activeFontSize;
    }
    return '11px';
  })();

  const addLink = () => {
    const url = window.prompt('Enter URL:');
    if (url) editor.chain().focus().setLink({ href: url }).run();
  };

  const mergeWithAdjacent = (direction: 'right' | 'down') => {
    if (editor.chain().focus().mergeCells().run()) return;

    try {
      const { state, view } = editor;
      const rect = selectedRect(state as any);
      if (!rect) return;

      const width = rect.map.width;
      const height = rect.map.height;

      if (direction === 'right' && rect.right >= width) return;
      if (direction === 'down' && rect.bottom >= height) return;

      const left = rect.left;
      const top = rect.top;
      const right = direction === 'right' ? rect.right + 1 : rect.right;
      const bottom = direction === 'down' ? rect.bottom + 1 : rect.bottom;

      const anchor = rect.map.map[top * width + left];
      const head = rect.map.map[(bottom - 1) * width + (right - 1)];

      const $anchor = state.doc.resolve(rect.tableStart + anchor);
      const $head = state.doc.resolve(rect.tableStart + head);

      view.dispatch(state.tr.setSelection(new CellSelection($anchor, $head)));
      pmMergeCells(view.state, view.dispatch);
      view.focus();
    } catch (_e) {
      // no-op
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
      <style>{`
        .a4-editor-shell {
          position: relative;
          width: ${A4_PAGE_WIDTH_PX}px;
          min-height: ${A4_PAGE_HEIGHT_PX}px;
        }

        .a4-page-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 1;
        }

        .a4-page {
          position: absolute;
          left: 0;
          width: ${A4_PAGE_WIDTH_PX}px;
          height: ${A4_PAGE_HEIGHT_PX}px;
          background: #fff;
          border: 1px solid #9ca3af;
          box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
        }

        .a4-page-boundary {
          position: absolute;
          left: 0;
          width: ${A4_PAGE_WIDTH_PX}px;
          border-top: 3px solid #374151;
        }

        .a4-margin-line {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 0;
          border-left: 1px dashed rgba(148, 163, 184, 0.55);
          pointer-events: none;
        }

        .tiptap-editor {
          position: relative;
          z-index: 10;
          min-height: var(--a4-total-height, ${A4_PAGE_HEIGHT_PX}px);
          background: transparent;
          color: #000;
        }

        .tiptap {
          color: #000;
          outline: none;
        }

        .tiptap p {
          margin: 0.5em 0;
          line-height: 1.5;
        }

        .tiptap p:first-child {
          margin-top: 0;
        }

        .tiptap p:last-child {
          margin-bottom: 0;
        }

        .tiptap-editor::before {
          content: '';
          display: block;
          height: ${EDITOR_FIRST_PAGE_BODY_SPACER_PX}px;
          width: 100%;
        }

        /* Table resize handles */
        .tiptap table {
          table-layout: fixed;
          border-collapse: collapse;
        }

        .tiptap td,
        .tiptap th {
          position: relative;
        }

        /* Column resize handle on right edge */
        .tiptap td::after,
        .tiptap th::after {
          content: '';
          position: absolute;
          right: -3px;
          top: 0;
          bottom: 0;
          width: 6px;
          background: linear-gradient(90deg, transparent 0%, #dbeafe 50%, transparent 100%);
          cursor: col-resize;
          opacity: 0;
          transition: opacity 0.15s, background 0.15s;
        }

        .tiptap td:hover::after,
        .tiptap th:hover::after {
          opacity: 1;
          background: linear-gradient(90deg, transparent 0%, #3b82f6 50%, transparent 100%);
        }

        /* Row resize handle on bottom edge */
        .tiptap tr:last-child td::before,
        .tiptap tr:last-child th::before {
          content: '';
          position: absolute;
          bottom: -3px;
          left: 0;
          right: 0;
          height: 6px;
          background: linear-gradient(180deg, transparent 0%, #dbeafe 50%, transparent 100%);
          cursor: row-resize;
          opacity: 0;
          transition: opacity 0.15s, background 0.15s;
        }

        .tiptap tr:last-child td:hover::before,
        .tiptap tr:last-child th:hover::before {
          opacity: 1;
          background: linear-gradient(180deg, transparent 0%, #3b82f6 50%, transparent 100%);
        }

        /* All rows get the bottom resize handle visibility */
        .tiptap tr td::before,
        .tiptap tr th::before {
          content: '';
          position: absolute;
          bottom: -3px;
          left: 0;
          right: 0;
          height: 6px;
          cursor: row-resize;
          opacity: 0;
          transition: opacity 0.15s, background 0.15s;
        }

        .tiptap tr td:hover::before,
        .tiptap tr th:hover::before {
          opacity: 1;
          background: linear-gradient(180deg, transparent 0%, #3b82f6 50%, transparent 100%);
        }

        /* Show handles on table cell hover */
        .tiptap td:hover,
        .tiptap th:hover {
          background-color: rgba(59, 130, 246, 0.05);
        }
      `}</style>
      {/* Ribbon Toolbar with Collapse Button */}
      <div className="bg-gray-50 border-b border-gray-200 sticky top-0 z-30">
        <div className="flex items-center justify-between px-3 py-2">
          <div className="hidden md:flex items-center flex-1">
            <button
              type="button"
              onClick={() => setToolbarCollapsed(!toolbarCollapsed)}
              className="mr-2 p-1.5 rounded hover:bg-gray-200 transition-colors"
              title={toolbarCollapsed ? "Expand toolbar" : "Collapse toolbar"}
            >
              {toolbarCollapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
            </button>
          </div>
          <div className="md:hidden">
            <button
              type="button"
              onClick={() => setToolbarCollapsed(!toolbarCollapsed)}
              className="p-1.5 rounded hover:bg-gray-200 transition-colors"
              title={toolbarCollapsed ? "Expand toolbar" : "Collapse toolbar"}
            >
              {toolbarCollapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {!toolbarCollapsed && (
          <>
        {/* Row 1 */}
        <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-gray-100">
          {/* Undo / Redo */}
          <ToolbarBtn title="Undo" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
            <Undo className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Redo" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
            <Redo className="w-4 h-4" />
          </ToolbarBtn>

          <ToolbarDivider />

          <div className="relative">
            <select
              title="Font Size"
              className="appearance-none bg-white border border-gray-300 rounded px-2 py-1 text-sm pr-5 cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-violet-400 w-20"
              value={currentFontSize}
              onChange={(e) => setFontSize(e.target.value)}
            >
              {FONT_SIZE_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
            <ChevronDown className="w-3 h-3 absolute right-1 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>

          <div className="relative">
            <select
              title="Line Height"
              className="appearance-none bg-white border border-gray-300 rounded px-2 py-1 text-sm pr-5 cursor-pointer hover:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-violet-400 w-20"
              value={currentLineHeight}
              onChange={(e) => setLineHeight(e.target.value)}
            >
              {LINE_HEIGHTS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <ChevronDown className="w-3 h-3 absolute right-1 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>

          <ToolbarDivider />

          {/* Bold / Italic / Underline / Strike */}
          <ToolbarBtn title="Bold (Ctrl+B)" onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')}>
            <Bold className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Italic (Ctrl+I)" onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')}>
            <Italic className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Underline (Ctrl+U)" onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')}>
            <UnderlineIcon className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Strikethrough" onClick={() => editor.chain().focus().toggleStrike().run()} active={editor.isActive('strike')}>
            <Strikethrough className="w-4 h-4" />
          </ToolbarBtn>

          <ToolbarDivider />

          {/* Text Color */}
          <div className="flex items-center gap-0.5">
            <span className="text-xs text-gray-600 mr-1">A</span>
            <input
              type="color"
              title="Text Color"
              className="w-6 h-6 rounded cursor-pointer border border-gray-300"
              defaultValue="#000000"
              onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            />
          </div>

          {/* Highlight */}
          <div className="flex items-center gap-0.5 ml-1">
            <span className="text-xs text-gray-600 mr-1 bg-yellow-200 px-1 rounded">H</span>
            <input
              type="color"
              title="Highlight Color"
              className="w-6 h-6 rounded cursor-pointer border border-gray-300"
              defaultValue="#fef08a"
              onChange={(e) => editor.chain().focus().toggleHighlight({ color: e.target.value }).run()}
            />
          </div>

          <ToolbarDivider />
        </div>

        {/* Row 2 */}
        <div className="flex flex-wrap items-center gap-0.5 px-3 py-1.5">
          {/* Alignment */}
          <ToolbarBtn title="Align Left" onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })}>
            <AlignLeft className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Align Center" onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })}>
            <AlignCenter className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Align Right" onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })}>
            <AlignRight className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Justify" onClick={() => editor.chain().focus().setTextAlign('justify').run()} active={editor.isActive({ textAlign: 'justify' })}>
            <AlignJustify className="w-4 h-4" />
          </ToolbarBtn>

          <ToolbarDivider />

          {/* Lists */}
          <ToolbarBtn title="Bullet List" onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')}>
            <List className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Numbered List" onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')}>
            <ListOrdered className="w-4 h-4" />
          </ToolbarBtn>

          <ToolbarDivider />

          {/* Table */}
          <ToolbarBtn title="Insert Table" onClick={insertTable}>
            <Table2 className="w-4 h-4" />
          </ToolbarBtn>
          <ToolbarBtn title="Add Table Row" onClick={() => editor.chain().focus().addRowAfter().run()}>
            <span className="text-xs font-semibold">+Row</span>
          </ToolbarBtn>
          <ToolbarBtn title="Add Table Column" onClick={() => editor.chain().focus().addColumnAfter().run()}>
            <span className="text-xs font-semibold">+Col</span>
          </ToolbarBtn>
          <ToolbarBtn title="Merge Selected Cells" onClick={() => editor.chain().focus().mergeCells().run()}>
            <span className="text-xs font-semibold">Merge Sel</span>
          </ToolbarBtn>
          <ToolbarBtn title="Merge With Right Cell" onClick={() => mergeWithAdjacent('right')}>
            <span className="text-xs font-semibold">Merge →</span>
          </ToolbarBtn>
          <ToolbarBtn title="Merge With Below Cell" onClick={() => mergeWithAdjacent('down')}>
            <span className="text-xs font-semibold">Merge ↓</span>
          </ToolbarBtn>
          <ToolbarBtn title="Split Cell" onClick={() => editor.chain().focus().splitCell().run()}>
            <span className="text-xs font-semibold">Split</span>
          </ToolbarBtn>
          <ToolbarBtn title="Delete Table" onClick={() => editor.chain().focus().deleteTable().run()}>
            <span className="text-xs font-semibold text-red-600">Del Tbl</span>
          </ToolbarBtn>

          {/* Horizontal Rule */}
          <ToolbarBtn title="Horizontal Rule" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
            <Minus className="w-4 h-4" />
          </ToolbarBtn>

          {/* Link */}
          <ToolbarBtn title="Insert Link" onClick={addLink} active={editor.isActive('link')}>
            <LinkIcon className="w-4 h-4" />
          </ToolbarBtn>

          <ToolbarDivider />

          {/* Blockquote */}
          <ToolbarBtn title="Blockquote" onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')}>
            <span className="text-xs font-bold px-0.5">"</span>
          </ToolbarBtn>

          {/* Code Block */}
          <ToolbarBtn title="Code Block" onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')}>
            <span className="text-xs font-mono px-0.5">&lt;/&gt;</span>
          </ToolbarBtn>

          {/* Clear Formatting */}
          <button
            type="button"
            title="Clear Formatting"
            onClick={() => editor.chain().focus().selectAll().unsetAllMarks().clearNodes().run()}
            className="ml-auto text-xs text-gray-500 hover:text-red-600 px-2 py-1 rounded border border-transparent hover:border-red-200 hover:bg-red-50 transition-colors"
          >
            Clear Format
          </button>
        </div>
          </>
        )}
      </div>

      {/* Editor area with Word-paper feel */}
      <div
        ref={editorViewportRef}
        className="bg-gray-100 p-2 sm:p-4 overflow-auto rounded-b-2xl"
        style={{ height: `${editorViewportHeight}px` }}
      >
        <div className="mx-auto" style={{ width: `${Math.round(A4_PAGE_WIDTH_PX * editorScale)}px` }}>
          <div
            className="a4-editor-shell mx-auto"
            style={{
              width: `${A4_PAGE_WIDTH_PX}px`,
              minHeight: `${pageCount * A4_PAGE_HEIGHT_PX}px`,
              transform: editorScale !== 1 ? `scale(${editorScale})` : undefined,
              transformOrigin: 'top left',
            }}
          >
            <div className="a4-page-layer">
              {Array.from({ length: pageCount }).map((_, index) => (
                <div key={`a4-page-${index + 1}`}>
                  <div
                    className="a4-page"
                    style={{ top: `${index * A4_PAGE_HEIGHT_PX}px` }}
                  />
                  <div
                    className="a4-margin-line"
                    style={{
                      left: `${EDITOR_CONTENT_LEFT_PX}px`,
                      top: `${index * A4_PAGE_HEIGHT_PX}px`,
                      height: `${A4_PAGE_HEIGHT_PX}px`,
                    }}
                  />
                  <div
                    className="a4-margin-line"
                    style={{
                      left: `${EDITOR_CONTENT_LEFT_PX + EDITOR_CONTENT_WIDTH_PX}px`,
                      top: `${index * A4_PAGE_HEIGHT_PX}px`,
                      height: `${A4_PAGE_HEIGHT_PX}px`,
                    }}
                  />
                </div>
              ))}
              {Array.from({ length: Math.max(0, pageCount - 1) }).map((_, index) => (
                <div
                  key={`a4-boundary-${index + 1}`}
                  className="a4-page-boundary"
                  style={{ top: `${(index + 1) * A4_PAGE_HEIGHT_PX}px` }}
                />
              ))}
            </div>

            <div
              className="relative"
              style={{
                minHeight: `${pageCount * A4_PAGE_HEIGHT_PX}px`,
                ['--a4-total-height' as any]: `${pageCount * A4_PAGE_HEIGHT_PX}px`,
              }}
            >
              <EditorContent editor={editor} />
            </div>

          </div>
        </div>
      </div>

      {/* Status bar */}
      <div className="bg-gray-50 border-t border-gray-200 px-4 py-1 flex items-center justify-between text-xs text-gray-400">
        <span>
          Words: {editor.storage.characterCount?.words?.() ?? editor.getText().trim().split(/\s+/).filter(Boolean).length}
        </span>
        <span>
          {editable ? 'Editing' : 'Read-only'}
        </span>
      </div>
    </div>
  );
}
