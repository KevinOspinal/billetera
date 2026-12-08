"use client";

import { useLayoutEffect, useRef, useState, type ChangeEvent, type ClipboardEvent, type ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { displayAmount, normalizeAmount } from "@/lib/money";
import { fieldClass } from "./controls";

type Props = Omit<ComponentProps<"input">, "defaultValue" | "onChange" | "value"> & { name: string; defaultValue?: string; bare?: boolean };

// Muestra 1.250.000 mientras se escribe y envía 1250000.
export function MoneyInput({ name, defaultValue = "", bare = false, className, ...props }: Props) {
  const [value, setValue] = useState(defaultValue);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  // Al aparecer un punto de miles, el cursor se queda junto a la cifra que se estaba escribiendo.
  useLayoutEffect(() => {
    if (caret.current === null || !input.current) return;
    const text = input.current.value;
    let position = 0;
    for (let seen = 0; position < text.length && seen < caret.current; position += 1) {
      if (text[position] !== ".") seen += 1;
    }
    input.current.setSelectionRange(position, position);
    caret.current = null;
  });

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const at = event.target.selectionStart ?? event.target.value.length;
    let text = event.target.value;
    // El punto del teclado numérico se entiende como coma decimal.
    if ((event.nativeEvent as InputEvent).data === ".") text = `${text.slice(0, at - 1)},${text.slice(at)}`;
    caret.current = text.slice(0, at).replace(/[^\d,]/g, "").length;
    setValue(normalizeAmount(text.replaceAll(".", "")));
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    setValue(normalizeAmount(event.clipboardData.getData("text")));
  }

  return (
    <>
      <input type="hidden" name={name} value={value.replace(/\.$/, "")} />
      <input
        ref={input}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        className={cn(!bare && fieldClass, className)}
        value={displayAmount(value)}
        onChange={handleChange}
        onPaste={handlePaste}
        {...props}
      />
    </>
  );
}
