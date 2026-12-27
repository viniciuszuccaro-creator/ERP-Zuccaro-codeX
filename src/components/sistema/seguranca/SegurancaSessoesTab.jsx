import React from 'react';
import { Tabs } from '@/components/ui/tabs';
import SessionsSecurityTab from '../configuracao-seguranca/SessionsSecurityTab';

export default function SegurancaSessoesTab(props) {
  return (
    <Tabs value="sessoes">
      <SessionsSecurityTab {...props} />
    </Tabs>
  );
}
