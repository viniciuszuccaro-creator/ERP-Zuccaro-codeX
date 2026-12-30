import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import LaunchpadCard from '../../financeiro/LaunchpadCard';

export default function ModulosGridExpedicao({ modules, onModuleClick }) {
  return (
    <Card className="border-0 shadow-sm flex-1" data-permission="Expedicao.visualizar" data-context-required="true">
      <CardContent className="p-2">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {modules.map((module) => (
            <LaunchpadCard
              key={module.title}
              title={module.title}
              description={module.description}
              icon={module.icon}
              onClick={() => onModuleClick(module)}
              color={module.color}
              badge={module.badge}
              dataPermission={`Expedicao.${module.sectionKey || module.title}.visualizar`}
              dataAction={`Expedicao.abrir.${module.sectionKey || module.title}`}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}