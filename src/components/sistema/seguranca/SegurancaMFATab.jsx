import React from 'react';
import { Tabs } from '@/components/ui/tabs';
import MfaSecurityTab from '../configuracao-seguranca/MfaSecurityTab';

export default function SegurancaMFATab(props) {
  return (
    <Tabs value="mfa">
      <MfaSecurityTab {...props} />
    </Tabs>
  );
}
