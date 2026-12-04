import { useCallback, useEffect, useRef, useState } from 'react';
import { getAdminAuthHeaders } from '../utils/adminAuth';
import { apiUrl } from '../utils/api';

const ALIGN_CLASSES = ['rte-img-left', 'rte-img-center', 'rte-img-right', 'rte-img-inline'];
const SIZE_PRESETS = [25, 50, 75, 100];
const MAX_HISTORY = 80;
const TAB_SPACES = '\u00a0\u00a0\u00a0\u00a0';

function getCaretRangeAtPoint(x, y) {
  if (document.caretRangeFromPoint) {
    return document.caretRangeFromPoint(x, y);
  }
  if (document.caretPositionFromPoint) {
    const pos = document.caretPositionFromPoint(x, y);
    if (pos) {
      const range = document.createRange();
      range.setStart(pos.offsetNode, pos.offset);
      range.collapse(true);
      return range;
    }
  }
  return null;
}

function detectMediaAlign(el) {
  if (!el) return 'center';
  if (el.classList.contains('rte-img-left')) return 'left';
  if (el.classList.contains('rte-img-right')) return 'right';
  if (el.classList.contains('rte-img-inline')) return 'inline';
  return 'center';
}

function detectMediaWidthPct(el, editorEl) {
  if (!el) return 55;
  const styleW = el.style?.width || '';
  if (styleW.endsWith('%')) {
    const parsed = Math.round(parseFloat(styleW));
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (editorEl && editorEl.clientWidth > 0) {
    const innerW = Math.max(editorEl.clientWidth - 28, 100);
    const pct = Math.round((el.getBoundingClientRect().width / innerW) * 100);
    if (Number.isFinite(pct) && pct > 0) return Math.min(100, Math.max(10, pct));
  }
  return 55;
}

function parseVideoLink(rawUrl) {
  const input = String(rawUrl || '').trim();
  if (!input) return null;

  // YouTube formats: watch?v=, youtu.be/, shorts/, embed/, live/
  const ytMatch = input.match(
    /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  if (ytMatch) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
    };
  }

  // Vimeo format: vimeo.com/<id>
  const vimeoMatch = input.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/i);
  if (vimeoMatch) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
    };
  }

  // Direct video URL (.mp4, .webm, .ogg, .mov, or /uploads/videos/...)
  if (/^(\/uploads\/videos\/|https?:\/\/.+\.(mp4|webm|ogg|mov)(\?.*)?$)/i.test(input)) {
    return {
      type: 'video',
      src: input,
    };
  }

  return null;
}

function isSelectionInsideList(editorEl) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || !editorEl) return false;
  let node = sel.anchorNode;
  while (node && node !== editorEl) {
    if (node.nodeType === Node.ELEMENT_NODE && ['LI', 'UL', 'OL'].includes(node.tagName)) {
      return true;
    }
    node = node.parentNode;
  }
  return false;
}

function placeCaretAtEnd(el) {
  if (!el) return;
  el.focus();
  const range = document.createRange();
  range.selectNodeContents(el);
  range.collapse(false);
  const sel = window.getSelection();
  if (sel) {
    sel.removeAllRanges();
    sel.addRange(range);
  }
}

function hasRichMedia(html) {
  return /<(img|video|iframe)\b/i.test(html || '');
}

export default function RichTextEditor({
  id,
  value = '',
  onChange,
  placeholder = 'Write here...',
  minHeight = 140,
  allowVideo = false,
}) {
  const editorRef = useRef(null);
  const wrapRef = useRef(null);
  const canvasWrapRef = useRef(null);
  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const savedRangeRef = useRef(null);
  const selectedMediaRef = useRef(null); // <img> or <div class="rte-media-block">
  const draggedMediaRef = useRef(null);
  const resizingRef = useRef(null);

  // Undo / Redo History Stack (text, Tab, formatting, images, AND videos/YouTube embeds)
  const historyRef = useRef({ stack: [''], index: 0 });
  const typingTimerRef = useRef(null);
  const lastEmittedHtmlRef = useRef(null);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

  const [openMenu, setOpenMenu] = useState(null); // 'heading' | 'list' | 'image' | 'video' | null
  const [showUrlForm, setShowUrlForm] = useState(false);
  const [imgUrlInput, setImgUrlInput] = useState('');
  const [imgAltInput, setImgAltInput] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [showVideoLinkForm, setShowVideoLinkForm] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoError, setVideoError] = useState('');

  const [mediaOverlay, setMediaOverlay] = useState(null);
  const [dropCaret, setDropCaret] = useState(null);
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);

  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    block: 'P',
    inList: false,
    align: 'left',
  });

  const syncHistoryButtons = useCallback(() => {
    const h = historyRef.current;
    setHistoryState({
      canUndo: h.index > 0,
      canRedo: h.index < h.stack.length - 1,
    });
  }, []);

  const pushHistorySnapshot = useCallback(
    (html) => {
      const h = historyRef.current;
      const current = h.stack[h.index];
      if (html === current) return;
      const nextStack = h.stack.slice(0, h.index + 1);
      nextStack.push(html);
      if (nextStack.length > MAX_HISTORY) {
        nextStack.shift();
      }
      historyRef.current = {
        stack: nextStack,
        index: nextStack.length - 1,
      };
      syncHistoryButtons();
    },
    [syncHistoryButtons]
  );

  const flushTypingSnapshot = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (editorRef.current) {
      pushHistorySnapshot(editorRef.current.innerHTML);
    }
  }, [pushHistorySnapshot]);

  const normalizeEditorMedia = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    el.querySelectorAll('img').forEach((img) => {
      if (!img.classList.contains('rte-img')) img.classList.add('rte-img');
      if (!ALIGN_CLASSES.some((c) => img.classList.contains(c))) {
        img.classList.add('rte-img-center');
      }
      img.setAttribute('draggable', 'true');
    });
    el.querySelectorAll('.rte-media-block').forEach((block) => {
      if (!ALIGN_CLASSES.some((c) => block.classList.contains(c))) {
        block.classList.add('rte-img-center');
      }
      block.setAttribute('contenteditable', 'false');
      block.setAttribute('draggable', 'true');
    });
  }, []);

  const syncMediaOverlay = useCallback(() => {
    const target = selectedMediaRef.current;
    const editorEl = editorRef.current;
    const canvasEl = canvasWrapRef.current;
    if (!target || !editorEl || !canvasEl || !editorEl.contains(target)) {
      selectedMediaRef.current = null;
      setMediaOverlay(null);
      return;
    }

    const rect = target.getBoundingClientRect();
    const canvasRect = canvasEl.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const top = rect.top - canvasRect.top;
    const left = rect.left - canvasRect.left;
    const isVideoBlock = target.classList.contains('rte-media-block');

    setMediaOverlay({
      top,
      left,
      width: rect.width,
      height: rect.height,
      align: detectMediaAlign(target),
      widthPct: detectMediaWidthPct(target, editorEl),
      toolbarBelow: top < 52,
      isVideo: isVideoBlock,
    });
  }, []);

  // Sync initial mount & external value changes without resetting history on internal edits
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const incoming = value || '';
    if (lastEmittedHtmlRef.current === null || (incoming !== lastEmittedHtmlRef.current && incoming !== el.innerHTML)) {
      el.innerHTML = incoming;
      normalizeEditorMedia();
      lastEmittedHtmlRef.current = incoming;
      historyRef.current = { stack: [el.innerHTML], index: 0 };
      syncHistoryButtons();
      selectedMediaRef.current = null;
      setMediaOverlay(null);
    }
  }, [value, normalizeEditorMedia, syncHistoryButtons]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const emitChange = useCallback(
    (options = {}) => {
      const { immediateHistory = false, skipHistory = false } = options;
      const el = editorRef.current;
      if (!el) return;
      normalizeEditorMedia();
      const html = el.innerHTML;
      const plain = el.textContent?.trim() || '';
      const out = plain === '' && !hasRichMedia(html) ? '' : html;
      lastEmittedHtmlRef.current = out;
      onChange(out);

      if (!skipHistory) {
        if (immediateHistory) {
          if (typingTimerRef.current) {
            clearTimeout(typingTimerRef.current);
            typingTimerRef.current = null;
          }
          pushHistorySnapshot(html);
        } else {
          if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
          typingTimerRef.current = setTimeout(() => {
            typingTimerRef.current = null;
            if (editorRef.current) {
              pushHistorySnapshot(editorRef.current.innerHTML);
            }
          }, 320);
        }
      }

      requestAnimationFrame(() => syncMediaOverlay());
    },
    [normalizeEditorMedia, onChange, pushHistorySnapshot, syncMediaOverlay]
  );

  // Full Undo (Ctrl+Z) & Redo (Ctrl+Y / Ctrl+Shift+Z)
  const handleUndo = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
      pushHistorySnapshot(el.innerHTML);
    }
    const h = historyRef.current;
    if (h.index <= 0) return;
    h.index -= 1;
    const prevHtml = h.stack[h.index] ?? '';
    el.innerHTML = prevHtml;
    normalizeEditorMedia();
    selectedMediaRef.current = null;
    setMediaOverlay(null);
    const plain = el.textContent?.trim() || '';
    const out = plain === '' && !hasRichMedia(prevHtml) ? '' : prevHtml;
    lastEmittedHtmlRef.current = out;
    onChange(out);
    syncHistoryButtons();
    placeCaretAtEnd(el);
  }, [normalizeEditorMedia, onChange, pushHistorySnapshot, syncHistoryButtons]);

  const handleRedo = useCallback(() => {
    const el = editorRef.current;
    if (!el) return;
    const h = historyRef.current;
    if (h.index >= h.stack.length - 1) return;
    h.index += 1;
    const nextHtml = h.stack[h.index] ?? '';
    el.innerHTML = nextHtml;
    normalizeEditorMedia();
    selectedMediaRef.current = null;
    setMediaOverlay(null);
    const plain = el.textContent?.trim() || '';
    const out = plain === '' && !hasRichMedia(nextHtml) ? '' : nextHtml;
    lastEmittedHtmlRef.current = out;
    onChange(out);
    syncHistoryButtons();
    placeCaretAtEnd(el);
  }, [normalizeEditorMedia, onChange, syncHistoryButtons]);

  // Close menus or selection when clicking outside
  useEffect(() => {
    const onDocMouseDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpenMenu(null);
        setShowUrlForm(false);
        setShowVideoLinkForm(false);
        selectedMediaRef.current = null;
        setMediaOverlay(null);
      }
    };
    const onWinResize = () => syncMediaOverlay();
    document.addEventListener('mousedown', onDocMouseDown);
    window.addEventListener('resize', onWinResize);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      window.removeEventListener('resize', onWinResize);
    };
  }, [syncMediaOverlay]);

  // Document-level keyboard shortcuts when an image or video block in THIS editor is selected
  useEffect(() => {
    const onDocKeyDown = (e) => {
      if (!selectedMediaRef.current) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const isMod = e.ctrlKey || e.metaKey;
      if (isMod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (isMod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === 'Escape') {
        selectedMediaRef.current = null;
        setMediaOverlay(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) return;
        if (
          document.activeElement === editorRef.current ||
          document.activeElement === document.body ||
          wrapRef.current?.contains(document.activeElement)
        ) {
          e.preventDefault();
          flushTypingSnapshot();
          const target = selectedMediaRef.current;
          selectedMediaRef.current = null;
          setMediaOverlay(null);
          target.remove();
          emitChange({ immediateHistory: true });
        }
      }
    };
    document.addEventListener('keydown', onDocKeyDown);
    return () => document.removeEventListener('keydown', onDocKeyDown);
  }, [emitChange, flushTypingSnapshot, handleRedo, handleUndo]);

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editorRef.current) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const refreshState = () => {
    saveSelection();
    try {
      const bold = document.queryCommandState('bold');
      const italic = document.queryCommandState('italic');
      const underline = document.queryCommandState('underline');
      const inUl = document.queryCommandState('insertUnorderedList');
      const inOl = document.queryCommandState('insertOrderedList');
      const rawBlock = String(document.queryCommandValue('formatBlock') || 'p')
        .toUpperCase()
        .replace(/[<>]/g, '');
      const block = ['H1', 'H2', 'H3'].includes(rawBlock) ? rawBlock : 'P';

      let align = 'left';
      if (document.queryCommandState('justifyCenter')) align = 'center';
      else if (document.queryCommandState('justifyRight')) align = 'right';
      else if (document.queryCommandState('justifyFull')) align = 'justify';
      else if (document.queryCommandState('justifyLeft')) align = 'left';
      else {
        const sel = window.getSelection();
        let node = sel?.anchorNode;
        if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
        while (node && node !== editorRef.current) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const ta = (node.style?.textAlign || window.getComputedStyle(node).textAlign || '').toLowerCase();
            if (ta === 'center' || ta === 'right' || ta === 'justify' || ta === 'left') {
              align = ta;
              break;
            }
          }
          node = node.parentElement;
        }
      }

      setActiveFormats({ bold, italic, underline, block, inList: inUl || inOl, align });
    } catch {
      // Ignore queryCommandState errors on detached nodes
    }
  };

  // Word-style Keyboard Handler: Tab / Shift+Tab + Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
  const handleEditorKeyDown = (e) => {
    const isMod = e.ctrlKey || e.metaKey;
    const keyLower = e.key.toLowerCase();

    if (isMod && keyLower === 'z') {
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
      return;
    }
    if (isMod && keyLower === 'y') {
      e.preventDefault();
      handleRedo();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = editorRef.current;
      if (!el) return;
      flushTypingSnapshot();

      if (isSelectionInsideList(el)) {
        document.execCommand(e.shiftKey ? 'outdent' : 'indent', false, null);
        emitChange({ immediateHistory: true });
        refreshState();
        return;
      }

      if (e.shiftKey) {
        const sel = window.getSelection();
        let removedSpaces = false;
        if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
          const range = sel.getRangeAt(0);
          const node = range.startContainer;
          const offset = range.startOffset;
          if (node.nodeType === Node.TEXT_NODE && offset > 0) {
            const before = node.textContent.slice(0, offset);
            const match = before.match(/([\u00a0 ]{1,4}|\t)$/);
            if (match) {
              const len = match[0].length;
              const delRange = document.createRange();
              delRange.setStart(node, offset - len);
              delRange.setEnd(node, offset);
              delRange.deleteContents();
              removedSpaces = true;
            }
          }
        }
        if (!removedSpaces) {
          document.execCommand('outdent', false, null);
        }
      } else {
        const inserted = document.execCommand('insertText', false, TAB_SPACES);
        if (!inserted) {
          const sel = window.getSelection();
          if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0);
            range.deleteContents();
            const textNode = document.createTextNode(TAB_SPACES);
            range.insertNode(textNode);
            range.setStartAfter(textNode);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
      }

      emitChange({ immediateHistory: true });
      refreshState();
      return;
    }

    if (e.key === 'Enter') {
      flushTypingSnapshot();
    }
  };

  const exec = (cmd, arg = null) => {
    flushTypingSnapshot();
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    setOpenMenu(null);
    setShowUrlForm(false);
    setShowVideoLinkForm(false);
    emitChange({ immediateHistory: true });
    refreshState();
  };

  const applyTextAlign = (alignment) => {
    const cmdMap = {
      left: 'justifyLeft',
      center: 'justifyCenter',
      right: 'justifyRight',
      justify: 'justifyFull',
    };
    const cmd = cmdMap[alignment];
    const el = editorRef.current;
    if (!cmd || !el) return;

    flushTypingSnapshot();
    el.focus();

    const sel = window.getSelection();
    if (sel && (!sel.rangeCount || !el.contains(sel.anchorNode))) {
      if (savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
        sel.removeAllRanges();
        sel.addRange(savedRangeRef.current);
      } else {
        const range = document.createRange();
        range.selectNodeContents(el);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }

    try {
      document.execCommand('styleWithCSS', false, true);
    } catch {
      // Ignore browsers that disallow styleWithCSS
    }
    document.execCommand(cmd, false, null);

    setOpenMenu(null);
    setShowUrlForm(false);
    setShowVideoLinkForm(false);
    emitChange({ immediateHistory: true });
    refreshState();
  };

  const applyHeading = (tag) => {
    flushTypingSnapshot();
    editorRef.current?.focus();
    document.execCommand('formatBlock', false, `<${tag}>`);
    setOpenMenu(null);
    emitChange({ immediateHistory: true });
    refreshState();
  };

  const selectMedia = useCallback(
    (target) => {
      if (!target || !editorRef.current?.contains(target)) return;
      selectedMediaRef.current = target;
      setOpenMenu(null);
      setShowUrlForm(false);
      setShowVideoLinkForm(false);
      syncMediaOverlay();
      if (target.tagName === 'IMG' && !target.complete) {
        target.addEventListener('load', () => syncMediaOverlay(), { once: true });
      }
    },
    [syncMediaOverlay]
  );

  // Insert an inline image node
  const insertImageNode = useCallback(
    (src, alt = '', customRange = null) => {
      const el = editorRef.current;
      if (!el || !src) return;
      flushTypingSnapshot();
      el.focus();

      const img = document.createElement('img');
      img.src = src;
      img.alt = alt || 'Article image';
      img.className = 'rte-img rte-img-center';
      img.style.width = '55%';
      img.setAttribute('draggable', 'true');
      img.addEventListener('load', () => syncMediaOverlay(), { once: true });

      const sel = window.getSelection();
      let range = customRange || savedRangeRef.current;
      if (!range || !el.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
      }

      try {
        range.deleteContents();
        range.insertNode(img);
        const afterRange = document.createRange();
        afterRange.setStartAfter(img);
        afterRange.collapse(true);
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(afterRange);
        }
        savedRangeRef.current = afterRange.cloneRange();
      } catch {
        el.appendChild(img);
      }

      emitChange({ immediateHistory: true });
      requestAnimationFrame(() => selectMedia(img));
    },
    [emitChange, flushTypingSnapshot, selectMedia, syncMediaOverlay]
  );

  // Insert an uploaded video OR YouTube/Vimeo embed block
  const insertVideoBlock = useCallback(
    (parsed, title = '', customRange = null) => {
      const el = editorRef.current;
      if (!el || !parsed) return;
      flushTypingSnapshot();
      el.focus();

      const wrapper = document.createElement('div');
      wrapper.className = 'rte-media-block rte-img-center';
      wrapper.setAttribute('contenteditable', 'false');
      wrapper.setAttribute('draggable', 'true');
      wrapper.setAttribute('data-media-type', parsed.type);
      wrapper.style.width = '75%';

      if (parsed.type === 'youtube' || parsed.type === 'vimeo') {
        const aspect = document.createElement('div');
        aspect.className = 'rte-video-aspect';
        const iframe = document.createElement('iframe');
        iframe.src = parsed.embedUrl;
        iframe.title = title || (parsed.type === 'youtube' ? 'YouTube video player' : 'Embedded video');
        iframe.setAttribute('frameborder', '0');
        iframe.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
        );
        iframe.setAttribute('allowfullscreen', 'true');
        aspect.appendChild(iframe);
        wrapper.appendChild(aspect);
      } else {
        const video = document.createElement('video');
        video.src = parsed.src;
        video.controls = true;
        video.setAttribute('controls', 'true');
        video.setAttribute('playsinline', 'true');
        video.setAttribute('preload', 'metadata');
        if (title) video.setAttribute('title', title);
        video.addEventListener('loadedmetadata', () => syncMediaOverlay(), { once: true });
        wrapper.appendChild(video);
      }

      // Insert block cleanly at top-level after current paragraph or at end
      let insertAfterNode = null;
      const range = customRange || savedRangeRef.current;
      if (range && el.contains(range.commonAncestorContainer)) {
        let topNode = range.commonAncestorContainer;
        if (topNode.nodeType === Node.TEXT_NODE) topNode = topNode.parentNode;
        while (topNode && topNode.parentNode && topNode.parentNode !== el) {
          topNode = topNode.parentNode;
        }
        if (topNode && topNode !== el) {
          insertAfterNode = topNode;
        }
      }

      if (insertAfterNode && insertAfterNode.nextSibling) {
        el.insertBefore(wrapper, insertAfterNode.nextSibling);
      } else {
        el.appendChild(wrapper);
      }

      // Ensure a clean trailing paragraph after the video so user can keep typing below it
      if (!wrapper.nextSibling) {
        const trailingP = document.createElement('p');
        trailingP.innerHTML = '<br>';
        el.appendChild(trailingP);
      }

      wrapper.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      emitChange({ immediateHistory: true });
      requestAnimationFrame(() => selectMedia(wrapper));
    },
    [emitChange, flushTypingSnapshot, selectMedia, syncMediaOverlay]
  );

  const uploadImageFile = useCallback(
    async (file, dropRange = null) => {
      if (!file || !file.type.startsWith('image/')) return;
      setUploadingImg(true);
      setUploadError('');
      try {
        const fd = new FormData();
        fd.append('imageFile', file);
        const res = await fetch(apiUrl('/api/uploads/image'), {
          method: 'POST',
          headers: getAdminAuthHeaders(),
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data?.ok && data.url) {
          insertImageNode(data.url, file.name.replace(/\.[^.]+$/, ''), dropRange);
          return;
        }
        throw new Error(data?.error || 'Upload failed');
      } catch {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            insertImageNode(reader.result, file.name.replace(/\.[^.]+$/, ''), dropRange);
          }
        };
        reader.readAsDataURL(file);
      } finally {
        setUploadingImg(false);
        setOpenMenu(null);
        setShowUrlForm(false);
      }
    },
    [insertImageNode]
  );

  const uploadVideoFile = useCallback(
    async (file, dropRange = null) => {
      if (!file || !file.type.startsWith('video/')) return;
      setUploadingVideo(true);
      setVideoError('');
      try {
        const fd = new FormData();
        fd.append('videoFile', file);
        const res = await fetch(apiUrl('/api/uploads/video'), {
          method: 'POST',
          headers: getAdminAuthHeaders(),
          body: fd,
        });
        const data = await res.json();
        if (res.ok && data?.ok && data.url) {
          insertVideoBlock(
            { type: 'video', src: data.url },
            file.name.replace(/\.[^.]+$/, ''),
            dropRange
          );
          setOpenMenu(null);
          setShowVideoLinkForm(false);
          return;
        }
        throw new Error(data?.error || 'Video upload failed.');
      } catch (err) {
        setVideoError(err.message || 'Video upload failed.');
      } finally {
        setUploadingVideo(false);
      }
    },
    [insertVideoBlock]
  );

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) uploadImageFile(file);
  };

  const handleVideoInputChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) uploadVideoFile(file);
  };

  const handleInsertUrlSubmit = (e) => {
    e.preventDefault();
    const cleanUrl = imgUrlInput.trim();
    if (!cleanUrl) {
      setUploadError('Please enter a valid image URL.');
      return;
    }
    setUploadError('');
    insertImageNode(cleanUrl, imgAltInput.trim());
    setImgUrlInput('');
    setImgAltInput('');
    setShowUrlForm(false);
    setOpenMenu(null);
  };

  const handleInsertVideoLinkSubmit = (e) => {
    e.preventDefault();
    const parsed = parseVideoLink(videoUrlInput);
    if (!parsed) {
      setVideoError('Enter a valid YouTube link (youtube.com / youtu.be), Vimeo, or .mp4/.webm URL.');
      return;
    }
    setVideoError('');
    insertVideoBlock(parsed, videoTitleInput.trim());
    setVideoUrlInput('');
    setVideoTitleInput('');
    setShowVideoLinkForm(false);
    setOpenMenu(null);
  };

  // Word-style Alignment / Text Wrap (works on BOTH images and video blocks)
  const setMediaAlign = (align) => {
    const target = selectedMediaRef.current;
    if (!target) return;
    flushTypingSnapshot();
    ALIGN_CLASSES.forEach((cls) => target.classList.remove(cls));
    target.classList.add(`rte-img-${align}`);

    const curPct = detectMediaWidthPct(target, editorRef.current);
    if ((align === 'left' || align === 'right') && curPct > 75) {
      target.style.width = '48%';
    } else if (align === 'inline' && curPct > 60) {
      target.style.width = '35%';
    }
    emitChange({ immediateHistory: true });
    requestAnimationFrame(() => syncMediaOverlay());
  };

  // Word-style Size Preset
  const setMediaWidthPct = (pct) => {
    const target = selectedMediaRef.current;
    if (!target) return;
    flushTypingSnapshot();
    target.style.width = `${pct}%`;
    if (target.tagName === 'IMG') {
      target.style.height = 'auto';
    }
    emitChange({ immediateHistory: true });
    requestAnimationFrame(() => syncMediaOverlay());
  };

  // Word-style Move Up / Move Down between paragraphs/blocks
  const moveSelectedMedia = (direction) => {
    const target = selectedMediaRef.current;
    const editorEl = editorRef.current;
    if (!target || !editorEl || !editorEl.contains(target)) return;
    flushTypingSnapshot();

    let topBlock = target;
    while (topBlock.parentNode && topBlock.parentNode !== editorEl) {
      topBlock = topBlock.parentNode;
    }

    const isWrappedInBlock = topBlock !== target;
    const blockHasOtherContent =
      isWrappedInBlock &&
      Array.from(topBlock.childNodes).some(
        (n) => n !== target && !(n.nodeType === Node.TEXT_NODE && !n.textContent.trim())
      );

    if (direction < 0) {
      if (blockHasOtherContent && target.previousSibling) {
        const prevSib = topBlock.previousElementSibling;
        if (prevSib && prevSib.tagName === 'P') {
          prevSib.insertBefore(target, prevSib.firstChild);
        } else {
          editorEl.insertBefore(target, topBlock);
        }
      } else {
        const prev = topBlock.previousElementSibling || topBlock.previousSibling;
        if (prev) {
          if ((isWrappedInBlock && !blockHasOtherContent) || target.classList.contains('rte-media-block')) {
            editorEl.insertBefore(topBlock, prev);
          } else if (prev.nodeType === Node.ELEMENT_NODE && ['P', 'DIV'].includes(prev.tagName)) {
            prev.insertBefore(target, prev.firstChild);
          } else {
            editorEl.insertBefore(target, prev);
          }
        }
      }
    } else {
      if (blockHasOtherContent && target.nextSibling) {
        const nextSib = topBlock.nextElementSibling;
        if (nextSib && nextSib.tagName === 'P') {
          nextSib.insertBefore(target, nextSib.firstChild);
        } else if (nextSib) {
          editorEl.insertBefore(target, nextSib);
        } else {
          editorEl.appendChild(target);
        }
      } else {
        const next = topBlock.nextElementSibling || topBlock.nextSibling;
        if (next) {
          if ((isWrappedInBlock && !blockHasOtherContent) || target.classList.contains('rte-media-block')) {
            if (next.nextSibling) {
              editorEl.insertBefore(topBlock, next.nextSibling);
            } else {
              editorEl.appendChild(topBlock);
            }
          } else if (next.nodeType === Node.ELEMENT_NODE && ['P', 'DIV'].includes(next.tagName)) {
            next.appendChild(target);
          } else if (next.nextSibling) {
            editorEl.insertBefore(target, next.nextSibling);
          } else {
            editorEl.appendChild(target);
          }
        }
      }
    }

    editorEl.querySelectorAll('p, div').forEach((node) => {
      if (
        node !== editorEl &&
        !node.classList.contains('rte-media-block') &&
        !node.classList.contains('rte-video-aspect') &&
        node.childNodes.length === 0 &&
        !node.textContent.trim()
      ) {
        node.remove();
      }
    });

    target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    emitChange({ immediateHistory: true });
    requestAnimationFrame(() => syncMediaOverlay());
  };

  const deleteSelectedMedia = () => {
    const target = selectedMediaRef.current;
    if (!target) return;
    flushTypingSnapshot();
    selectedMediaRef.current = null;
    setMediaOverlay(null);
    target.remove();
    emitChange({ immediateHistory: true });
  };

  // Interactive Corner Drag-to-Resize
  const startResize = (e, corner) => {
    e.preventDefault();
    e.stopPropagation();
    const target = selectedMediaRef.current;
    const editorEl = editorRef.current;
    if (!target || !editorEl) return;

    flushTypingSnapshot();
    const startX = e.clientX;
    const startWidth = target.getBoundingClientRect().width;
    const maxW = Math.max(editorEl.clientWidth - 28, 120);
    const dir = corner.includes('w') ? -1 : 1;

    resizingRef.current = { startX, startWidth, maxW, dir };

    const onMouseMove = (moveEvt) => {
      if (!resizingRef.current || !selectedMediaRef.current) return;
      const { startX: sx, startWidth: sw, maxW: mw, dir: d } = resizingRef.current;
      const minPx = selectedMediaRef.current.classList.contains('rte-media-block') ? 180 : 60;
      const nextPx = Math.min(mw, Math.max(minPx, sw + (moveEvt.clientX - sx) * d));
      const pct = Math.min(100, Math.max(20, Math.round((nextPx / mw) * 100)));
      selectedMediaRef.current.style.width = `${pct}%`;
      if (selectedMediaRef.current.tagName === 'IMG') {
        selectedMediaRef.current.style.height = 'auto';
      }
      syncMediaOverlay();
    };

    const onMouseUp = () => {
      resizingRef.current = null;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      emitChange({ immediateHistory: true });
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  // Drag-and-Drop Repositioning inside Canvas (Images + Video Blocks)
  const handleEditorDragStart = (e) => {
    const el = editorRef.current;
    if (!el || !e.target) return;
    const mediaTarget =
      e.target.tagName === 'IMG'
        ? e.target
        : e.target.closest?.('.rte-media-block');
    if (mediaTarget && el.contains(mediaTarget)) {
      flushTypingSnapshot();
      draggedMediaRef.current = mediaTarget;
      setIsDraggingMedia(true);
      setMediaOverlay(null);
      e.dataTransfer.effectAllowed = 'move';
      try {
        e.dataTransfer.setData('text/plain', 'rte-internal-media');
      } catch {
        // Ignore dataTransfer restriction
      }
    }
  };

  const handleEditorDragOver = (e) => {
    const hasFiles = e.dataTransfer?.types && Array.from(e.dataTransfer.types).includes('Files');
    if (!draggedMediaRef.current && !hasFiles) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = draggedMediaRef.current ? 'move' : 'copy';

    const range = getCaretRangeAtPoint(e.clientX, e.clientY);
    const canvasEl = canvasWrapRef.current;
    if (range && canvasEl && editorRef.current?.contains(range.startContainer)) {
      const rect = range.getBoundingClientRect();
      const canvasRect = canvasEl.getBoundingClientRect();
      if (rect && (rect.height > 0 || rect.top > 0)) {
        setDropCaret({
          top: rect.top - canvasRect.top,
          left: Math.max(8, rect.left - canvasRect.left),
          height: Math.max(20, rect.height || 22),
        });
      }
    }
  };

  const handleEditorDragEnd = () => {
    draggedMediaRef.current = null;
    setIsDraggingMedia(false);
    setDropCaret(null);
    requestAnimationFrame(() => syncMediaOverlay());
  };

  const handleEditorDrop = (e) => {
    const el = editorRef.current;
    if (!el) return;

    if (draggedMediaRef.current) {
      e.preventDefault();
      const media = draggedMediaRef.current;
      draggedMediaRef.current = null;
      setIsDraggingMedia(false);
      setDropCaret(null);

      const range = getCaretRangeAtPoint(e.clientX, e.clientY);
      if (
        range &&
        el.contains(range.startContainer) &&
        range.startContainer !== media &&
        !media.contains(range.startContainer)
      ) {
        if (media.classList.contains('rte-media-block')) {
          let topNode = range.startContainer;
          if (topNode.nodeType === Node.TEXT_NODE) topNode = topNode.parentNode;
          while (topNode && topNode.parentNode && topNode.parentNode !== el) {
            topNode = topNode.parentNode;
          }
          if (topNode && topNode !== el && topNode !== media) {
            el.insertBefore(media, topNode);
          } else {
            el.appendChild(media);
          }
        } else {
          try {
            range.insertNode(media);
          } catch {
            el.appendChild(media);
          }
        }
      }
      emitChange({ immediateHistory: true });
      requestAnimationFrame(() => selectMedia(media));
      return;
    }

    const droppedFiles = Array.from(e.dataTransfer?.files || []);
    const imgFile = droppedFiles.find((f) => f.type.startsWith('image/'));
    if (imgFile) {
      e.preventDefault();
      setDropCaret(null);
      const dropRange = getCaretRangeAtPoint(e.clientX, e.clientY);
      uploadImageFile(imgFile, dropRange);
      return;
    }

    if (allowVideo) {
      const vidFile = droppedFiles.find((f) => f.type.startsWith('video/'));
      if (vidFile) {
        e.preventDefault();
        setDropCaret(null);
        const dropRange = getCaretRangeAtPoint(e.clientX, e.clientY);
        uploadVideoFile(vidFile, dropRange);
      }
    }
  };

  const handleEditorPaste = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((item) => item.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      const file = imgItem.getAsFile();
      if (file) {
        saveSelection();
        uploadImageFile(file);
      }
    }
  };

  const handleEditorClick = (e) => {
    const mediaBlock = e.target?.closest?.('.rte-media-block');
    if (mediaBlock && editorRef.current?.contains(mediaBlock)) {
      selectMedia(mediaBlock);
    } else if (e.target && e.target.tagName === 'IMG') {
      selectMedia(e.target);
    } else {
      selectedMediaRef.current = null;
      setMediaOverlay(null);
      refreshState();
    }
  };

  const headingLabel = activeFormats.block === 'P' ? 'H1' : activeFormats.block;

  return (
    <div className="rte-wrap" ref={wrapRef}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileInputChange}
      />
      {allowVideo && (
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/ogg,video/quicktime,video/*"
          style={{ display: 'none' }}
          onChange={handleVideoInputChange}
        />
      )}

      {/* Formatting Toolbar */}
      <div className="rte-toolbar" role="toolbar" aria-label="Text formatting">
        {/* Heading Dropdown */}
        <div className="rte-dropdown-wrap">
          <button
            type="button"
            className={`rte-btn rte-btn-drop${openMenu === 'heading' || activeFormats.block !== 'P' ? ' active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setShowUrlForm(false);
              setShowVideoLinkForm(false);
              setOpenMenu((m) => (m === 'heading' ? null : 'heading'));
            }}
            aria-expanded={openMenu === 'heading'}
            title="Text style / Heading"
          >
            <span style={{ fontWeight: 700, fontSize: '0.84rem' }}>{headingLabel}</span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {openMenu === 'heading' && (
            <div className="rte-menu" role="menu">
              <button
                type="button"
                className={`rte-menu-item${activeFormats.block === 'P' ? ' is-current' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHeading('p')}
              >
                Normal text
              </button>
              <button
                type="button"
                className={`rte-menu-item${activeFormats.block === 'H1' ? ' is-current' : ''}`}
                style={{ fontSize: '1.12rem', fontWeight: 800 }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHeading('h1')}
              >
                Heading 1
              </button>
              <button
                type="button"
                className={`rte-menu-item${activeFormats.block === 'H2' ? ' is-current' : ''}`}
                style={{ fontSize: '1.0rem', fontWeight: 700 }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHeading('h2')}
              >
                Heading 2
              </button>
              <button
                type="button"
                className={`rte-menu-item${activeFormats.block === 'H3' ? ' is-current' : ''}`}
                style={{ fontSize: '0.92rem', fontWeight: 700 }}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyHeading('h3')}
              >
                Heading 3
              </button>
            </div>
          )}
        </div>

        {/* List & Indent Dropdown */}
        <div className="rte-dropdown-wrap">
          <button
            type="button"
            className={`rte-btn rte-btn-drop${openMenu === 'list' || activeFormats.inList ? ' active' : ''}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setShowUrlForm(false);
              setShowVideoLinkForm(false);
              setOpenMenu((m) => (m === 'list' ? null : 'list'));
            }}
            aria-expanded={openMenu === 'list'}
            title="Lists & Indentation"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="9" y1="6" x2="20" y2="6" />
              <line x1="9" y1="12" x2="20" y2="12" />
              <line x1="9" y1="18" x2="20" y2="18" />
              <circle cx="4" cy="6" r="1.2" fill="currentColor" />
              <circle cx="4" cy="12" r="1.2" fill="currentColor" />
              <circle cx="4" cy="18" r="1.2" fill="currentColor" />
            </svg>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {openMenu === 'list' && (
            <div className="rte-menu" role="menu">
              <button type="button" className="rte-menu-item" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertUnorderedList')}>
                Bulleted list
              </button>
              <button type="button" className="rte-menu-item" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('insertOrderedList')}>
                Numbered list
              </button>
              <div className="rte-menu-sep" />
              <button type="button" className="rte-menu-item" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('indent')}>
                Increase indent (Tab)
              </button>
              <button type="button" className="rte-menu-item" onMouseDown={(e) => e.preventDefault()} onClick={() => exec('outdent')}>
                Decrease indent (Shift+Tab)
              </button>
            </div>
          )}
        </div>

        <span className="rte-sep" />

        {/* Bold */}
        <button
          type="button"
          className={`rte-btn${activeFormats.bold ? ' active' : ''}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('bold')}
          title="Bold (Ctrl+B)"
          aria-label="Bold"
        >
          <strong style={{ fontSize: '0.94rem', fontWeight: 800 }}>B</strong>
        </button>

        {/* Italic */}
        <button
          type="button"
          className={`rte-btn${activeFormats.italic ? ' active' : ''}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('italic')}
          title="Italic (Ctrl+I)"
          aria-label="Italic"
        >
          <em style={{ fontSize: '0.96rem', fontFamily: 'Georgia, serif', fontStyle: 'italic' }}>I</em>
        </button>

        {/* Underline */}
        <button
          type="button"
          className={`rte-btn${activeFormats.underline ? ' active' : ''}`}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec('underline')}
          title="Underline (Ctrl+U)"
          aria-label="Underline"
        >
          <span style={{ textDecoration: 'underline', fontSize: '0.9rem', fontWeight: 600 }}>U</span>
        </button>

        <span className="rte-sep" />

        {/* Text Alignment: Left / Center / Right / Justify */}
        <button
          type="button"
          className={`rte-btn${activeFormats.align === 'left' ? ' active' : ''}`}
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => applyTextAlign('left')}
          title="Align Left"
          aria-label="Align Left"
          aria-pressed={activeFormats.align === 'left'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="15" y2="12" />
            <line x1="3" y1="18" x2="18" y2="18" />
          </svg>
        </button>

        <button
          type="button"
          className={`rte-btn${activeFormats.align === 'center' ? ' active' : ''}`}
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => applyTextAlign('center')}
          title="Align Center"
          aria-label="Align Center"
          aria-pressed={activeFormats.align === 'center'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="6" y1="12" x2="18" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
        </button>

        <button
          type="button"
          className={`rte-btn${activeFormats.align === 'right' ? ' active' : ''}`}
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => applyTextAlign('right')}
          title="Align Right"
          aria-label="Align Right"
          aria-pressed={activeFormats.align === 'right'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="9" y1="12" x2="21" y2="12" />
            <line x1="6" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <button
          type="button"
          className={`rte-btn${activeFormats.align === 'justify' ? ' active' : ''}`}
          onMouseDown={(e) => {
            e.preventDefault();
            saveSelection();
          }}
          onClick={() => applyTextAlign('justify')}
          title="Justify"
          aria-label="Justify"
          aria-pressed={activeFormats.align === 'justify'}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <span className="rte-sep" />

        {/* Insert Image Dropdown */}
        <div className="rte-dropdown-wrap">
          <button
            type="button"
            className={`rte-btn rte-btn-drop${openMenu === 'image' ? ' active' : ''}`}
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => {
              setUploadError('');
              setShowUrlForm(false);
              setShowVideoLinkForm(false);
              setOpenMenu((m) => (m === 'image' ? null : 'image'));
            }}
            aria-expanded={openMenu === 'image'}
            title="Insert Image (Upload or URL)"
            aria-label="Insert Image"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2.5" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span style={{ fontSize: '0.79rem', fontWeight: 600 }}>
              {uploadingImg ? 'Uploading...' : 'Image'}
            </span>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {openMenu === 'image' && (
            <div className="rte-menu rte-image-menu" role="menu">
              <button
                type="button"
                className="rte-menu-item rte-menu-icon-item"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpenMenu(null);
                  fileInputRef.current?.click();
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <span>Upload from computer</span>
              </button>

              <button
                type="button"
                className={`rte-menu-item rte-menu-icon-item${showUrlForm ? ' is-current' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setShowUrlForm((v) => !v)}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <span>Insert from URL</span>
              </button>

              {showUrlForm && (
                <div className="rte-url-form">
                  <input
                    type="url"
                    className="rte-url-input"
                    placeholder="https://example.com/photo.jpg"
                    value={imgUrlInput}
                    onChange={(e) => setImgUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleInsertUrlSubmit(e);
                    }}
                    autoFocus
                  />
                  <input
                    type="text"
                    className="rte-url-input"
                    placeholder="Alt text (optional)"
                    value={imgAltInput}
                    onChange={(e) => setImgAltInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleInsertUrlSubmit(e);
                    }}
                  />
                  {uploadError && <div className="rte-url-error">{uploadError}</div>}
                  <button type="button" className="rte-url-submit" onClick={handleInsertUrlSubmit}>
                    Insert Image
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Insert Video Dropdown (Upload Video or YouTube / Vimeo Link) */}
        {allowVideo && (
          <div className="rte-dropdown-wrap">
            <button
              type="button"
              className={`rte-btn rte-btn-drop${openMenu === 'video' ? ' active' : ''}`}
              onMouseDown={(e) => {
                e.preventDefault();
                saveSelection();
              }}
              onClick={() => {
                setVideoError('');
                setShowUrlForm(false);
                setShowVideoLinkForm(false);
                setOpenMenu((m) => (m === 'video' ? null : 'video'));
              }}
              aria-expanded={openMenu === 'video'}
              title="Insert Video (Upload or YouTube Link)"
              aria-label="Insert Video"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="23 7 16 12 23 17 23 7" />
                <rect x="1" y="5" width="15" height="14" rx="2.5" />
              </svg>
              <span style={{ fontSize: '0.79rem', fontWeight: 600 }}>
                {uploadingVideo ? 'Uploading...' : 'Video'}
              </span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>

            {openMenu === 'video' && (
              <div className="rte-menu rte-image-menu" role="menu">
                <button
                  type="button"
                  className="rte-menu-item rte-menu-icon-item"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setOpenMenu(null);
                    videoInputRef.current?.click();
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                  <span>Upload video (MP4 / WebM)</span>
                </button>

                <button
                  type="button"
                  className={`rte-menu-item rte-menu-icon-item${showVideoLinkForm ? ' is-current' : ''}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowVideoLinkForm((v) => !v)}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="20" height="14" rx="4" />
                    <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" />
                  </svg>
                  <span>YouTube / Video link</span>
                </button>

                {showVideoLinkForm && (
                  <div className="rte-url-form">
                    <input
                      type="url"
                      className="rte-url-input"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={videoUrlInput}
                      onChange={(e) => setVideoUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleInsertVideoLinkSubmit(e);
                      }}
                      autoFocus
                    />
                    <input
                      type="text"
                      className="rte-url-input"
                      placeholder="Video title (optional)"
                      value={videoTitleInput}
                      onChange={(e) => setVideoTitleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleInsertVideoLinkSubmit(e);
                      }}
                    />
                    {videoError && <div className="rte-url-error">{videoError}</div>}
                    <button type="button" className="rte-url-submit" onClick={handleInsertVideoLinkSubmit}>
                      Embed Video
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <span className="rte-sep" />

        {/* Undo (Ctrl+Z) & Redo (Ctrl+Y) */}
        <button
          type="button"
          className="rte-btn"
          disabled={!historyState.canUndo}
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 14 4 9 9 4" />
            <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
          </svg>
        </button>

        <button
          type="button"
          className="rte-btn"
          disabled={!historyState.canRedo}
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleRedo}
          title="Redo (Ctrl+Y / Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 14 20 9 15 4" />
            <path d="M4 20v-7a4 4 0 0 1 4-4h12" />
          </svg>
        </button>

        <span className="rte-hint">Tab indent &bull; Ctrl+Z undo &bull; Click media to wrap/move</span>
      </div>

      {/* Editable Rich Content Canvas + Word-Style Media Overlay */}
      <div className={`rte-canvas-wrap${isDraggingMedia ? ' is-dragging' : ''}`} ref={canvasWrapRef}>
        <div
          id={id}
          ref={editorRef}
          className="rte-editor rich-content"
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          style={{ minHeight }}
          onInput={() => emitChange()}
          onKeyDown={handleEditorKeyDown}
          onKeyUp={refreshState}
          onMouseUp={refreshState}
          onFocus={refreshState}
          onClick={handleEditorClick}
          onScroll={syncMediaOverlay}
          onDragStart={handleEditorDragStart}
          onDragOver={handleEditorDragOver}
          onDragEnd={handleEditorDragEnd}
          onDrop={handleEditorDrop}
          onPaste={handleEditorPaste}
        />

        {dropCaret && (
          <div
            className="rte-drop-caret"
            style={{ top: dropCaret.top, left: dropCaret.left, height: dropCaret.height }}
          />
        )}

        {/* Word-Style Selected Image / Video Frame + Corner Resize Handles + Floating Toolbar */}
        {mediaOverlay && (
          <>
            <div
              className="rte-img-selection-box"
              style={{
                top: mediaOverlay.top,
                left: mediaOverlay.left,
                width: mediaOverlay.width,
                height: mediaOverlay.height,
              }}
            >
              <span className="rte-size-badge">
                {mediaOverlay.isVideo ? `Video • ${mediaOverlay.widthPct}%` : `${mediaOverlay.widthPct}%`}
              </span>
              <span className="rte-resize-handle nw" onMouseDown={(e) => startResize(e, 'nw')} title="Drag to resize" />
              <span className="rte-resize-handle ne" onMouseDown={(e) => startResize(e, 'ne')} title="Drag to resize" />
              <span className="rte-resize-handle sw" onMouseDown={(e) => startResize(e, 'sw')} title="Drag to resize" />
              <span className="rte-resize-handle se" onMouseDown={(e) => startResize(e, 'se')} title="Drag to resize" />
            </div>

            <div
              className="rte-img-toolbar"
              style={{
                top: mediaOverlay.toolbarBelow
                  ? Math.min(mediaOverlay.top + mediaOverlay.height + 8, (canvasWrapRef.current?.clientHeight || 300) - 44)
                  : Math.max(6, mediaOverlay.top - 46),
                left: Math.max(8, Math.min(mediaOverlay.left, Math.max(8, (canvasWrapRef.current?.clientWidth || 480) - 430))),
              }}
              onMouseDown={(e) => e.preventDefault()}
            >
              <div className="rte-img-group" role="group" aria-label="Text wrapping and alignment">
                <button
                  type="button"
                  className={`rte-img-btn${mediaOverlay.align === 'left' ? ' active' : ''}`}
                  onClick={() => setMediaAlign('left')}
                  title="Wrap Left (text flows right)"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <rect x="3" y="4" width="8" height="8" rx="1" fill="currentColor" fillOpacity="0.25" />
                    <line x1="14" y1="6" x2="21" y2="6" />
                    <line x1="14" y1="10" x2="21" y2="10" />
                    <line x1="3" y1="16" x2="21" y2="16" />
                    <line x1="3" y1="20" x2="18" y2="20" />
                  </svg>
                  <span>Left</span>
                </button>
                <button
                  type="button"
                  className={`rte-img-btn${mediaOverlay.align === 'center' ? ' active' : ''}`}
                  onClick={() => setMediaAlign('center')}
                  title="Center Block"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <line x1="4" y1="4" x2="20" y2="4" />
                    <rect x="6" y="8" width="12" height="8" rx="1" fill="currentColor" fillOpacity="0.25" />
                    <line x1="4" y1="20" x2="20" y2="20" />
                  </svg>
                  <span>Center</span>
                </button>
                <button
                  type="button"
                  className={`rte-img-btn${mediaOverlay.align === 'right' ? ' active' : ''}`}
                  onClick={() => setMediaAlign('right')}
                  title="Wrap Right (text flows left)"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <rect x="13" y="4" width="8" height="8" rx="1" fill="currentColor" fillOpacity="0.25" />
                    <line x1="3" y1="6" x2="10" y2="6" />
                    <line x1="3" y1="10" x2="10" y2="10" />
                    <line x1="3" y1="16" x2="21" y2="16" />
                    <line x1="6" y1="20" x2="21" y2="20" />
                  </svg>
                  <span>Right</span>
                </button>
                {!mediaOverlay.isVideo && (
                  <button
                    type="button"
                    className={`rte-img-btn${mediaOverlay.align === 'inline' ? ' active' : ''}`}
                    onClick={() => setMediaAlign('inline')}
                    title="Inline with text"
                  >
                    <span>Inline</span>
                  </button>
                )}
              </div>

              <span className="rte-img-sep" />

              <div className="rte-img-group" role="group" aria-label="Media width">
                {SIZE_PRESETS.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    className={`rte-img-btn rte-img-pct${Math.abs(mediaOverlay.widthPct - pct) <= 5 ? ' active' : ''}`}
                    onClick={() => setMediaWidthPct(pct)}
                    title={`Set width to ${pct}%`}
                  >
                    {pct}%
                  </button>
                ))}
              </div>

              <span className="rte-img-sep" />

              <div className="rte-img-group" role="group" aria-label="Move or remove media">
                <button
                  type="button"
                  className="rte-img-btn"
                  onClick={() => moveSelectedMedia(-1)}
                  title="Move Up"
                  aria-label="Move Up"
                >
                  &uarr;
                </button>
                <button
                  type="button"
                  className="rte-img-btn"
                  onClick={() => moveSelectedMedia(1)}
                  title="Move Down"
                  aria-label="Move Down"
                >
                  &darr;
                </button>
                <button
                  type="button"
                  className="rte-img-btn rte-img-danger"
                  onClick={deleteSelectedMedia}
                  title="Remove"
                  aria-label="Remove"
                >
                  &times;
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
