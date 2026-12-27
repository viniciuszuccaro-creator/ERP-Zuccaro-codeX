import React from 'react';
import { Tabs } from '@/components/ui/tabs';
import PasswordSecurityTab from '../configuracao-seguranca/PasswordSecurityTab';

export default function SegurancaSenhasTab(props) {
  return (
    <Tabs value="senhas">
      <PasswordSecurityTab {...props} />
    </Tabs>
  );
}
