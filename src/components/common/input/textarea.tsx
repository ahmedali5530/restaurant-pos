import {ChangeEvent, forwardRef, HTMLProps, Ref, useCallback, useEffect, useId, useRef, useState} from "react";
import { cn } from "@/lib/utils.ts";
import {VirtualKeyboard} from "@/components/common/input/virtual.keyboard.tsx";
import {useOnScreenKeyboard} from "@/hooks/useOnScreenKeyboard.ts";

interface InputProps extends HTMLProps<HTMLTextAreaElement>{
  label?: string;
  enableKeyboard?: boolean;
}

export const Textarea = forwardRef((
  props: InputProps, ref: Ref<HTMLTextAreaElement>
) => {
  const {enableKeyboard = true, label, id: providedId, ...rest} = props;
  const generatedId = useId();
  const id = providedId ?? generatedId;

  const [showKeyboard, setShowKeyboard] = useState(false);
  const [keyboardValue, setKeyboardValue] = useState((props.value as any)?.toString?.() || '');
  const inputElRef = useRef<HTMLTextAreaElement | null>(null);

  const keyboardEnabled = useOnScreenKeyboard(enableKeyboard);

  const assignRef = useCallback((node: HTMLTextAreaElement | null) => {
    inputElRef.current = node;
    if (typeof ref === 'function') {
      ref(node);
    } else if (ref && typeof (ref as any) === 'object') {
      (ref as any).current = node;
    }
  }, [ref]);

  const handleMouseDownOpen = useCallback((e: any) => {
    if (props.onMouseDown) props.onMouseDown(e);
    if (!keyboardEnabled) return;
    if (e.defaultPrevented) return;
    e.preventDefault();
    setKeyboardValue((props.value as any)?.toString?.() || '');
    setShowKeyboard(true);
  }, [keyboardEnabled, props.onMouseDown, props.value]);

  const handleKeyboardClose = useCallback(() => {
    setShowKeyboard(false);
    if (inputElRef.current) {
      requestAnimationFrame(() => {
        if (inputElRef.current) inputElRef.current.blur();
      });
    }
  }, []);

  const emitKeyboardChange = useCallback((value: string) => {
    if (!props.onChange) {
      return;
    }

    const syntheticEvent = {
      target: {value},
      currentTarget: {value},
    } as ChangeEvent<HTMLTextAreaElement>;

    props.onChange(syntheticEvent);
  }, [props]);

  // Keep internal keyboardValue in sync with external value when keyboard is not open
  useEffect(() => {
    if (!keyboardEnabled) return;
    if (!showKeyboard) {
      const next = (props.value as any)?.toString?.() || '';
      if (next !== keyboardValue) {
        setKeyboardValue(next);
      }
    }
  }, [props.value, keyboardEnabled, showKeyboard]);

  return (
    <>
      {label && <label htmlFor={id} className="form-label">{label}</label>}
      <textarea
        {...rest}
        id={id}
        className={
          cn(
            'form-control mousetrap',
            props.className && props.className
          )
        }
        ref={assignRef}
        value={keyboardEnabled ? keyboardValue : rest.value}
        onChange={keyboardEnabled ? undefined : rest.onChange}
        readOnly={keyboardEnabled ? true : rest.readOnly}
        onMouseDown={keyboardEnabled ? handleMouseDownOpen : rest.onMouseDown}
      />
      {keyboardEnabled && showKeyboard && (
        <VirtualKeyboard
          open={showKeyboard}
          onClose={handleKeyboardClose}
          type={undefined}
          placeholder={props.placeholder}
          value={keyboardValue}
          onChange={(v) => {
            setKeyboardValue(v);
            emitKeyboardChange(v);
          }}
        />
      )}
    </>
  );
});
