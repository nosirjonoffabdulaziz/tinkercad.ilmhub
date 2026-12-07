import { useEffect } from 'react';
import { useEditor } from '../stores/editorStore';
import { fitToScreen } from '../canvas/viewport';
import { saveNow } from '../editor/actions';

const typing = (el: EventTarget | null) => {
  const e = el as HTMLElement | null;
  return !!e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable);
};

/** Editor keyboard shortcuts (disabled while typing in text fields). */
export function useEditorKeys(onHelp: () => void, onSaved: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target)) return;
      if (document.querySelector('[role="dialog"]')) return;
      const st = useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (mod && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) st.redo();
        else st.undo();
        return;
      }
      if (mod && k === 'y') {
        e.preventDefault();
        st.redo();
        return;
      }
      if (mod && k === 'd') {
        e.preventDefault();
        st.duplicateSelection();
        return;
      }
      if (mod && k === 's') {
        e.preventDefault();
        void saveNow().then((ok) => ok && onSaved());
        return;
      }
      if (mod || e.altKey) return;
      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          e.preventDefault();
          st.deleteSelection();
          break;
        case 'Escape':
          if (st.pending) st.cancelWire();
          else if (st.selection.length) st.setSelection([]);
          else if (st.tool !== 'select') st.setTool('select');
          break;
        case 'r':
        case 'R':
          st.rotateSelection(e.shiftKey ? -1 : 1);
          break;
        case 'f':
        case 'F':
          fitToScreen();
          break;
        case 'w':
        case 'W':
          st.setTool('wire');
          break;
        case 'v':
        case 'V':
          st.setTool('select');
          break;
        case 'h':
        case 'H':
          st.setTool('pan');
          break;
        case '?':
          onHelp();
          break;
        default:
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onHelp, onSaved]);
}

/** Debounced autosave to IndexedDB whenever the circuit changes. */
export function useAutosave() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastRev = useEditor.getState().revision;
    const unsub = useEditor.subscribe((s) => {
      if (s.revision === lastRev || !s.project) return;
      lastRev = s.revision;
      if (s.txOpen) return; // save after the drag finishes
      clearTimeout(timer);
      timer = setTimeout(() => void saveNow(), 700);
    });
    const unsubTx = useEditor.subscribe((s, prev) => {
      if (prev.txOpen && !s.txOpen && s.saveState === 'dirty') {
        clearTimeout(timer);
        timer = setTimeout(() => void saveNow(), 400);
      }
    });
    const flush = () => {
      if (useEditor.getState().saveState === 'dirty') void saveNow();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      unsub();
      unsubTx();
      clearTimeout(timer);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, []);
}
