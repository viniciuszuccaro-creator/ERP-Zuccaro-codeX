import React, { useRef } from 'react';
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
  const inputRef = useRef(/** @type {HTMLInputElement | null} */ (null));

  return (
    <>
      <input ref={inputRef} type="file" accept={accept} onChange={onChange} disabled={disabled} hidden />
      <Button type="button" disabled={disabled} className={className} onClick={() => inputRef.current?.click()}>
        {children}
      </Button>
    </>
  );
}
