import { X } from "lucide-react";
import { forwardRef, useEffect, useRef } from "react";
import { t, useUiLang } from "@/lib/i18n";

const VOWELS = "अ आ इ ई उ ऊ ए ऐ ओ औ".split(" ");
const CONSONANTS_ONE = "क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण".split(" ");
const CONSONANTS_TWO = "त थ द ध न प फ ब भ म य र ल व श ष स ह".split(" ");
const MATRAS = "ा ि ी ु ू े ै ो ौ ं ः ्".split(" ");

interface DevanagariKeyboardProps {
  isOpen: boolean;
  onClose: () => void;
  onInsert: (char: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  maxHeight?: number;
}

export const DevanagariKeyboard = forwardRef<HTMLDivElement, DevanagariKeyboardProps>(
  function DevanagariKeyboard(
  {
  isOpen,
  onClose,
  onInsert,
  onBackspace,
  onSpace,
  maxHeight,
}: DevanagariKeyboardProps,
  ref,
) {
  const panelRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const lang = useUiLang();

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        (!innerRef.current || !innerRef.current.contains(e.target as Node))
      ) {
        onClose();
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", onClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const KeyButton = ({ char, onClick }: { char: string; onClick: () => void }) => (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded bg-secondary text-lg hover:bg-secondary/80 text-foreground"
    >
      {char}
    </button>
  );

  return (
    <div
      ref={(node) => {
        panelRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      className="bg-background"
      style={{ animation: "slideDown 150ms ease-out", maxHeight: maxHeight ?? undefined }}
    >
      <div ref={innerRef} className="mx-auto max-w-3xl px-5 py-3 overflow-y-auto">
        <div className="flex flex-col gap-2">
          {/* Vowels */}
          <div className="flex flex-wrap gap-1">
            {VOWELS.map((char) => (
              <KeyButton key={char} char={char} onClick={() => onInsert(char)} />
            ))}
          </div>
          {/* Consonants 1 */}
          <div className="flex flex-wrap gap-1">
            {CONSONANTS_ONE.map((char) => (
              <KeyButton key={char} char={char} onClick={() => onInsert(char)} />
            ))}
          </div>
          {/* Consonants 2 */}
          <div className="flex flex-wrap gap-1">
            {CONSONANTS_TWO.map((char) => (
              <KeyButton key={char} char={char} onClick={() => onInsert(char)} />
            ))}
          </div>
          {/* Matras */}
          <div className="flex flex-wrap gap-1">
            {MATRAS.map((char) => (
              <KeyButton key={char} char={char} onClick={() => onInsert(char)} />
            ))}
          </div>
          {/* Controls */}
          <div className="flex gap-2 mt-2">
            <button
              type="button"
              onClick={onSpace}
              className="flex-1 rounded bg-secondary px-4 py-2 hover:bg-secondary/80 text-sm"
            >
              {t("Space")}
            </button>
            <button
              type="button"
              onClick={onBackspace}
              className="flex-1 rounded bg-secondary px-4 py-2 hover:bg-secondary/80 text-sm"
            >
              {t("Backspace")}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded bg-secondary px-4 py-2 hover:bg-secondary/80 text-sm"
            >
              {t("Close")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});