"use client";

import { useEffect, useRef, useState } from "react";
import { htmlFromPlainText, plainTextFromHtml, sanitizeRichHtml } from "@/lib/sanitize-html";

const COLORS = [
  { label: "Тёмный", value: "#243447" },
  { label: "Серый", value: "#6b7280" },
  { label: "Синий", value: "#2f6fed" },
  { label: "Зелёный", value: "#1f7a4d" },
  { label: "Красный", value: "#b42318" },
  { label: "Коричневый", value: "#8a5a3a" },
];

const SIZES = [
  { label: "S", value: "0.9rem" },
  { label: "M", value: "1rem" },
  { label: "L", value: "1.15rem" },
  { label: "XL", value: "1.35rem" },
];

type Props = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
};

function runCommand(command: string, value?: string) {
  document.execCommand(command, false, value);
}

export function RichTextEditor({ value, onChange, placeholder }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const lastEmitted = useRef("");
  const ready = useRef(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const next = sanitizeRichHtml(htmlFromPlainText(value || ""));
    if (!ready.current) {
      el.innerHTML = next || "";
      lastEmitted.current = next;
      ready.current = true;
      return;
    }
    if (next === lastEmitted.current) return;
    if (document.activeElement === el) return;
    el.innerHTML = next || "";
    lastEmitted.current = next;
  }, [value]);

  function emit() {
    const el = editorRef.current;
    if (!el) return;
    const html = sanitizeRichHtml(el.innerHTML);
    lastEmitted.current = html;
    onChange(html);
  }

  function wrap(command: string, arg?: string) {
    editorRef.current?.focus();
    runCommand("styleWithCSS", "true");
    runCommand(command, arg);
    emit();
  }

  function applyColor(color: string) {
    wrap("foreColor", color);
  }

  function applySize(size: string) {
    editorRef.current?.focus();
    runCommand("styleWithCSS", "true");
    runCommand("fontSize", "7");
    editorRef.current?.querySelectorAll('font[size="7"]').forEach((node) => {
      const span = document.createElement("span");
      span.style.fontSize = size;
      span.innerHTML = (node as HTMLElement).innerHTML;
      node.replaceWith(span);
    });
    editorRef.current
      ?.querySelectorAll(
        'span[style*="font-size: xxx-large"], span[style*="font-size: -webkit-xxx-large"]',
      )
      .forEach((node) => {
        (node as HTMLElement).style.fontSize = size;
      });
    emit();
  }

  function applyLink() {
    const url = window.prompt("Ссылка (https://…)", "https://");
    if (!url) return;
    wrap("createLink", url.trim());
  }

  const empty = !plainTextFromHtml(value || "");

  return (
    <div className={`rich-editor${focused ? " is-focused" : ""}`}>
      <div className="rich-editor__toolbar" role="toolbar" aria-label="Форматирование">
        <button type="button" className="rich-editor__btn" title="Полужирный" onClick={() => wrap("bold")}>
          <strong>B</strong>
        </button>
        <button type="button" className="rich-editor__btn" title="Курсив" onClick={() => wrap("italic")}>
          <em>I</em>
        </button>
        <button type="button" className="rich-editor__btn" title="Подчёркнутый" onClick={() => wrap("underline")}>
          <span className="rich-editor__u">U</span>
        </button>
        <button type="button" className="rich-editor__btn" title="Зачёркнутый" onClick={() => wrap("strikeThrough")}>
          <span className="rich-editor__s">S</span>
        </button>

        <span className="rich-editor__sep" aria-hidden />

        <label className="rich-editor__select">
          <span className="sr-only">Цвет текста</span>
          <select
            defaultValue=""
            aria-label="Цвет текста"
            onChange={(e) => {
              if (e.target.value) applyColor(e.target.value);
              e.target.value = "";
            }}
          >
            <option value="" disabled>
              Цвет
            </option>
            {COLORS.map((color) => (
              <option key={color.value} value={color.value}>
                {color.label}
              </option>
            ))}
          </select>
        </label>

        <label className="rich-editor__select">
          <span className="sr-only">Размер текста</span>
          <select
            defaultValue=""
            aria-label="Размер текста"
            onChange={(e) => {
              if (e.target.value) applySize(e.target.value);
              e.target.value = "";
            }}
          >
            <option value="" disabled>
              Размер
            </option>
            {SIZES.map((size) => (
              <option key={size.value} value={size.value}>
                {size.label}
              </option>
            ))}
          </select>
        </label>

        <span className="rich-editor__sep" aria-hidden />

        <button
          type="button"
          className="rich-editor__btn"
          title="Маркированный список"
          onClick={() => wrap("insertUnorderedList")}
        >
          List
        </button>
        <button
          type="button"
          className="rich-editor__btn"
          title="Нумерованный список"
          onClick={() => wrap("insertOrderedList")}
        >
          1.
        </button>

        <span className="rich-editor__sep" aria-hidden />

        <button type="button" className="rich-editor__btn" title="По левому краю" onClick={() => wrap("justifyLeft")}>
          L
        </button>
        <button type="button" className="rich-editor__btn" title="По центру" onClick={() => wrap("justifyCenter")}>
          C
        </button>
        <button type="button" className="rich-editor__btn" title="По правому краю" onClick={() => wrap("justifyRight")}>
          R
        </button>

        <span className="rich-editor__sep" aria-hidden />

        <button type="button" className="rich-editor__btn" title="Ссылка" onClick={applyLink}>
          Link
        </button>
        <button type="button" className="rich-editor__btn" title="Очистить формат" onClick={() => wrap("removeFormat")}>
          Clear
        </button>
      </div>

      <div className="rich-editor__shell">
        {empty && !focused ? (
          <p className="rich-editor__placeholder">{placeholder || "Текст описания"}</p>
        ) : null}
        <div
          ref={editorRef}
          className="rich-editor__surface"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Полное описание"
          onInput={emit}
          onBlur={() => {
            setFocused(false);
            emit();
          }}
          onFocus={() => setFocused(true)}
        />
      </div>
    </div>
  );
}
