import type { ChangeEvent, ComponentProps, ReactNode } from 'react';

import { Bold, Code, Eye, Heading, Italic, Link2, List, ListOrdered, Minus, Pencil, TextQuote } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { cn, hasContent } from '../../utils/cn';
import { FieldHelper, Label } from '../ui/field';
import { SegmentedControl } from '../ui/toggle-group';
import { Tooltip } from '../ui/tooltip';
import { CharsRemaining } from './CharsRemaining';
import { MarkdownContent } from './MarkdownContent';

type Mode = 'write' | 'preview';

export type TextareaMarkdownProps = Omit<ComponentProps<'textarea'>, 'value' | 'onChange' | 'rows'> & {
  value?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  label?: ReactNode;
  helperText?: ReactNode;
  error?: boolean;
  minRows?: number;
};

const MODES = [
  {
    value: 'write' as const,
    label: (
      <>
        <Pencil /> Écrire
      </>
    ),
  },
  {
    value: 'preview' as const,
    label: (
      <>
        <Eye /> Aperçu
      </>
    ),
  },
];

const ToolButton = ({ children, title, onClick }: { children: ReactNode; title: string; onClick: () => void }) => (
  <Tooltip title={title}>
    <button
      type="button"
      aria-label={title}
      onClick={onClick}
      className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring [&_svg]:size-4.5"
    >
      {children}
    </button>
  </Tooltip>
);

export const TextareaMarkdown = ({
  value,
  onChange,
  maxLength,
  minRows = 4,
  label,
  helperText,
  error = false,
  required,
  className,
  id: givenId,
  ref,
  ...props
}: TextareaMarkdownProps) => {
  const generatedId = useId();
  const id = givenId ?? generatedId;
  const helperId = `${id}-helper`;
  const [mode, setMode] = useState<Mode>('write');
  const internalRef = useRef<HTMLTextAreaElement>(null);

  // Historique d'annulation
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const isUndoRedoRef = useRef<boolean>(false);

  // Gérer Ctrl+Z et Ctrl+Y
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.userAgent.toUpperCase().indexOf('MAC') >= 0;
      const isCtrlOrCmd = isMac ? e.metaKey : e.ctrlKey;

      if (isCtrlOrCmd && e.key === 'z' && !e.shiftKey) {
        // Ctrl+Z / Cmd+Z : Undo
        e.preventDefault();
        if (historyIndexRef.current > 0) {
          isUndoRedoRef.current = true;
          historyIndexRef.current--;
          const previousValue = historyRef.current[historyIndexRef.current];
          if (onChange) {
            const event = {
              target: { value: previousValue },
              currentTarget: { value: previousValue },
            } as ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
            onChange(event);
          }
        }
      } else if (isCtrlOrCmd && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        // Ctrl+Y / Cmd+Shift+Z : Redo
        e.preventDefault();
        if (historyIndexRef.current < historyRef.current.length - 1) {
          isUndoRedoRef.current = true;
          historyIndexRef.current++;
          const nextValue = historyRef.current[historyIndexRef.current];
          if (onChange) {
            const event = {
              target: { value: nextValue },
              currentTarget: { value: nextValue },
            } as ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;
            onChange(event);
          }
        }
      }
    };

    const textarea = internalRef.current;
    if (textarea) {
      textarea.addEventListener('keydown', handleKeyDown);
      return () => textarea.removeEventListener('keydown', handleKeyDown);
    }
  }, [onChange]);

  // Ajouter à l'historique quand la valeur change
  useEffect(() => {
    if (isUndoRedoRef.current) {
      isUndoRedoRef.current = false;
      return;
    }

    const currentValue = value ?? '';

    // Ajouter à l'historique seulement si la valeur a changé
    if (historyRef.current[historyIndexRef.current] !== currentValue) {
      // Supprimer tout ce qui est après l'index actuel (si on a fait undo puis on modifie)
      historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
      // Ajouter la nouvelle valeur
      historyRef.current.push(currentValue);
      historyIndexRef.current = historyRef.current.length - 1;

      // Limiter l'historique à 50 entrées
      if (historyRef.current.length > 50) {
        historyRef.current.shift();
        historyIndexRef.current--;
      }
    }
  }, [value]);

  const insertMarkdown = (
    before: string,
    after = '',
    placeholder = '',
    type: 'inline' | 'line-start' | 'separator' = 'inline',
  ) => {
    const inputElement = internalRef.current;
    if (!onChange || !inputElement) return;

    // Focus d'abord pour s'assurer que les positions sont correctes
    inputElement.focus();

    const currentValue = value ?? '';
    let newValue = '';
    let newCursorPos = 0;

    // Récupérer la position du curseur depuis l'input element
    const start = inputElement.selectionStart ?? 0;
    const end = inputElement.selectionEnd ?? 0;
    const hasSelection = start !== end;

    if (type === 'inline') {
      // Pour gras, italique, code, lien : entourer la sélection ou insérer avec placeholder
      if (hasSelection) {
        // Cas 1: Zone sélectionnée -> entourer avec before/after
        const selectedText = currentValue.substring(start, end);
        newValue = currentValue.substring(0, start) + before + selectedText + after + currentValue.substring(end);
        newCursorPos = start + before.length + selectedText.length + after.length;
      } else if (currentValue === '') {
        // Cas 2: Textarea vide -> insérer au début
        newValue = before + placeholder + after;
        newCursorPos = before.length;
      } else {
        // Cas 3: Curseur positionné mais rien de sélectionné -> insérer à la position du curseur
        newValue = currentValue.substring(0, start) + before + placeholder + after + currentValue.substring(start);
        newCursorPos = start + before.length;
      }
    } else if (type === 'line-start') {
      // Pour titres, listes, citations : insérer au début de la ligne
      if (hasSelection) {
        // Zone sélectionnée -> insérer au début de la première ligne de la sélection
        const beforeSelection = currentValue.substring(0, start);
        const lineStart = beforeSelection.lastIndexOf('\n') + 1;
        newValue = currentValue.substring(0, lineStart) + before + currentValue.substring(lineStart);
        newCursorPos = start + before.length;
      } else if (currentValue === '') {
        // Textarea vide -> insérer une nouvelle ligne au début
        newValue = before + placeholder;
        newCursorPos = before.length;
      } else {
        // Curseur positionné -> insérer au début de la ligne courante
        const beforeCursor = currentValue.substring(0, start);
        const lineStart = beforeCursor.lastIndexOf('\n') + 1;
        newValue = currentValue.substring(0, lineStart) + before + currentValue.substring(lineStart);
        newCursorPos = start + before.length;
      }
    } else if (type === 'separator') {
      // Pour séparateur : insérer \n---\n
      if (hasSelection) {
        // Zone sélectionnée -> insérer au début de la première ligne de la sélection
        const beforeSelection = currentValue.substring(0, start);
        const lineStart = beforeSelection.lastIndexOf('\n') + 1;
        newValue = currentValue.substring(0, lineStart) + before + currentValue.substring(lineStart);
        newCursorPos = lineStart + before.length;
      } else if (currentValue === '') {
        // Textarea vide -> insérer au début
        newValue = before;
        newCursorPos = before.length;
      } else {
        // Curseur positionné -> insérer au début de la ligne courante
        const beforeCursor = currentValue.substring(0, start);
        const lineStart = beforeCursor.lastIndexOf('\n') + 1;
        newValue = currentValue.substring(0, lineStart) + before + currentValue.substring(lineStart);
        newCursorPos = lineStart + before.length;
      }
    }

    // Créer un événement pour déclencher onChange de React
    const event = {
      target: { value: newValue },
      currentTarget: { value: newValue },
    } as ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

    onChange(event);

    // Repositionner le curseur après l'insertion
    requestAnimationFrame(() => {
      inputElement.focus();
      inputElement.setSelectionRange(newCursorPos, newCursorPos);
    });
  };

  const handleHeading = () => insertMarkdown('## ', '', 'Titre', 'line-start');
  const handleBold = () => insertMarkdown('**', '**', 'texte en gras', 'inline');
  const handleItalic = () => insertMarkdown('_', '_', 'texte en italique', 'inline');
  const handleLink = () => insertMarkdown('[', '](https://exemple.com)', 'texte du lien', 'inline');
  const handleQuote = () => insertMarkdown('> ', '', 'citation', 'line-start');
  const handleList = () => insertMarkdown('- ', '', 'élément de liste', 'line-start');
  const handleOrderedList = () => insertMarkdown('1. ', '', 'élément de liste', 'line-start');
  const handleSeparator = () => insertMarkdown('\n---\n', '', '', 'separator');
  const handleCode = () => insertMarkdown('`', '`', 'code', 'inline');

  const displayValue = value ?? '';
  const hasHelper = hasContent(helperText) || maxLength !== undefined;

  return (
    <div className={cn('flex w-full min-w-0 flex-col gap-1.5', className)}>
      {hasContent(label) ? (
        <Label htmlFor={id} required={required}>
          {label}
        </Label>
      ) : null}
      <div
        className={cn(
          'overflow-hidden rounded-xl border border-input bg-card transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25',
          error && 'border-destructive',
        )}
      >
        <div className="flex flex-col gap-1 border-b bg-muted/50 p-1.5 sm:flex-row sm:items-center">
          <SegmentedControl aria-label="Mode d'édition" size="sm" value={mode} options={MODES} onChange={setMode} />
          {mode === 'write' && (
            <div className="flex overflow-x-auto [scrollbar-width:none]">
              <ToolButton title="Titre" onClick={handleHeading}>
                <Heading />
              </ToolButton>
              <ToolButton title="Gras" onClick={handleBold}>
                <Bold strokeWidth={3} />
              </ToolButton>
              <ToolButton title="Italique" onClick={handleItalic}>
                <Italic />
              </ToolButton>
              <ToolButton title="Lien" onClick={handleLink}>
                <Link2 />
              </ToolButton>
              <ToolButton title="Citation" onClick={handleQuote}>
                <TextQuote />
              </ToolButton>
              <ToolButton title="Liste à puces" onClick={handleList}>
                <List />
              </ToolButton>
              <ToolButton title="Liste numérotée" onClick={handleOrderedList}>
                <ListOrdered />
              </ToolButton>
              <ToolButton title="Séparation" onClick={handleSeparator}>
                <Minus />
              </ToolButton>
              <ToolButton title="Code" onClick={handleCode}>
                <Code />
              </ToolButton>
            </div>
          )}
        </div>

        {mode === 'write' ? (
          <textarea
            id={id}
            ref={element => {
              // Connecter la ref interne
              internalRef.current = element;
              // Propager la ref externe si elle existe
              if (typeof ref === 'function') {
                ref(element);
              } else if (ref) {
                ref.current = element;
              }
            }}
            value={displayValue}
            onChange={onChange}
            maxLength={maxLength}
            rows={minRows}
            required={required}
            aria-invalid={error || undefined}
            aria-describedby={hasHelper ? helperId : undefined}
            className="field-sizing-content block min-h-26 w-full resize-none bg-transparent px-3.5 py-3 text-base outline-none placeholder:text-muted-foreground disabled:opacity-60 md:text-sm"
            {...props}
          />
        ) : (
          <MarkdownContent
            text={displayValue === '' ? '*Aucun contenu à prévisualiser*' : displayValue}
            className="min-h-26 overflow-auto px-3.5 py-3 text-base md:text-sm"
          />
        )}
      </div>
      {hasHelper && (
        <FieldHelper id={helperId} error={error}>
          {hasContent(helperText) ? helperText : <CharsRemaining max={maxLength ?? 0} value={displayValue} />}
        </FieldHelper>
      )}
    </div>
  );
};
