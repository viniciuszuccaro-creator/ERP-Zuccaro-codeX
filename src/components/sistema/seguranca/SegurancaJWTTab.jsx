import React from 'react';
import { Tabs } from '@/components/ui/tabs';
import JwtSecurityTab from '../configuracao-seguranca/JwtSecurityTab';

export default function SegurancaJWTTab(props) {
  return (
    <Tabs value="jwt">
      <JwtSecurityTab {...props} />
    </Tabs>
  );
}
