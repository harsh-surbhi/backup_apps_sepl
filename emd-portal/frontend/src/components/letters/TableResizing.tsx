import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { DecorationSet } from '@tiptap/pm/view';

export const TableResizing = Extension.create({
  name: 'tableResizing',

  addStorage() {
    return {
      columnWidths: new Map<string, number>(),
      rowHeights: new Map<string, number>(),
    };
  },

  addOptions() {
    return {
      onResizeComplete: null as ((html: string) => void) | null,
    };
  },

  addProseMirrorPlugins() {
    const onResizeComplete = this.options.onResizeComplete;
    let resizing = false;
    let resizeDir: 'col' | 'row' | null = null;
    let startX = 0;
    let startY = 0;
    let cellElement: HTMLTableCellElement | null = null;
    let rowElement: HTMLTableRowElement | null = null;
    let cellIndex = 0;
    let startWidth = 0;
    let startHeight = 0;
    let latestEditorRoot: HTMLElement | null = null;

    const handleMouseDown = (e: MouseEvent, editorRoot?: HTMLElement) => {
      const target = e.target as HTMLElement;
      const cell = target.closest('td, th') as HTMLTableCellElement | null;

      if (editorRoot) {
        latestEditorRoot = editorRoot;
      }

      if (!cell) return;

      const rect = cell.getBoundingClientRect();
      const distToRight = rect.right - e.clientX;
      const distToBottom = rect.bottom - e.clientY;

      // Check if click is near right edge (column resize)
      if (distToRight < 6 && distToBottom > 6) {
        e.preventDefault();
        e.stopPropagation();
        resizing = true;
        resizeDir = 'col';
        startX = e.clientX;
        cellElement = cell;
        cellIndex = cell.cellIndex;
        startWidth = cell.offsetWidth;
        document.body.style.cursor = 'col-resize';
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        return;
      }

      // Check if click is near bottom edge (row resize)
      if (distToBottom < 6 && distToRight > 6) {
        e.preventDefault();
        e.stopPropagation();
        resizing = true;
        resizeDir = 'row';
        startY = e.clientY;
        rowElement = cell.closest('tr') as HTMLTableRowElement;
        startHeight = rowElement?.offsetHeight || 0;
        document.body.style.cursor = 'row-resize';
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        return;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!resizing) return;

      if (resizeDir === 'col' && cellElement) {
        const deltaX = e.clientX - startX;
        const newWidth = Math.max(30, startWidth + deltaX);

        // Apply width to this cell and all cells in the same column
        const table = cellElement.closest('table');
        if (table) {
          const rows = Array.from(table.querySelectorAll('tr'));
          rows.forEach((row) => {
            const cells = Array.from(row.querySelectorAll('td, th'));
            if (cells[cellIndex]) {
              const cell = cells[cellIndex] as HTMLTableCellElement;
              cell.style.width = `${newWidth}px`;
              cell.style.minWidth = `${newWidth}px`;
              cell.style.maxWidth = `${newWidth}px`;
            }
          });
        }
      } else if (resizeDir === 'row' && rowElement) {
        const deltaY = e.clientY - startY;
        const newHeight = Math.max(30, startHeight + deltaY);
        rowElement.style.height = `${newHeight}px`;
        rowElement.style.minHeight = `${newHeight}px`;
      }
    };

    const handleMouseUp = () => {
      if (resizing) {
        resizing = false;
        resizeDir = null;
        document.body.style.cursor = 'auto';
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);

        // Persist the sizing data
        if (cellElement) {
          const table = cellElement.closest('table');
          if (table) {
            const tableId = table.getAttribute('data-table-id') || `table-${Date.now()}`;
            if (!table.hasAttribute('data-table-id')) {
              table.setAttribute('data-table-id', tableId);
            }
            const width = `${cellElement.offsetWidth}px`;
            const rows = Array.from(table.querySelectorAll('tr'));
            rows.forEach((row) => {
              const cells = Array.from(row.querySelectorAll('td, th'));
              if (cells[cellIndex]) {
                const tableCell = cells[cellIndex] as HTMLTableCellElement;
                tableCell.dataset.colWidth = width;
                tableCell.style.width = width;
                tableCell.style.minWidth = width;
                tableCell.style.maxWidth = width;
                tableCell.setAttribute('width', width);
              }
            });
          }
        }

        if (rowElement) {
          const height = `${rowElement.offsetHeight}px`;
          rowElement.dataset.rowHeight = height;
          rowElement.setAttribute('height', height);
          const rowCells = Array.from(rowElement.querySelectorAll('td, th'));
          rowCells.forEach((cell) => {
            const htmlCell = cell as HTMLElement;
            htmlCell.dataset.rowHeight = height;
            htmlCell.setAttribute('height', height);
          });
        }

        if (onResizeComplete && latestEditorRoot) {
          window.setTimeout(() => {
            onResizeComplete(latestEditorRoot?.innerHTML || '');
          }, 0);
        }

        cellElement = null;
        rowElement = null;
      }
    };

    return [
      new Plugin({
        key: new PluginKey('tableResizing'),
        props: {
          decorations: () => DecorationSet.empty,
          handleDOMEvents: {
            mousedown: (view, e) => {
              handleMouseDown(e as MouseEvent, view.dom as HTMLElement);
              return false;
            },
          },
        },
      }),
    ];
  },

  addKeyboardShortcuts() {
    return {};
  },
});
