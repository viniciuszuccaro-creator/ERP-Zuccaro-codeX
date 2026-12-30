import React, { useId, useRef } from 'react';
import { Button } from '@/components/ui/button';

/**
 * @param {{
 *   accept: string,
 *   children: React.ReactNode,
 *   className?: string,
 *   disabled?: boolean,
 *   onChange: React.ChangeEventHandler<HTMLInputElement>
 * }} props
 */
export function FilePickerButton({ accept, children, className, disabled, onChange }) {
  const inputId = useId();
  const inputRef = useRef(/** @type {HTMLInputElement | null} */ (null));

  return (
    <>
      <input id={inputId} ref={inputRef} type="file" accept={accept} onChange={onChange} disabled={disabled} hidden />
      <Button type="button" aria-controls={inputId} disabled={disabled} className={className} onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
    </>
  );
}
