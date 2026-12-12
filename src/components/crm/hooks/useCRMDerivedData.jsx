import {
  CRM_OPORTUNIDADES_LIST_LIMIT,
  deriveCrmLaunchpadKpis,
} from '@/components/crm/crmLaunchpadKpis';

export { CRM_OPORTUNIDADES_LIST_LIMIT, deriveCrmLaunchpadKpis };

export default function useCRMDerivedData({
  oportunidades = [],
  totalCount = null,
  countStatus = 'unknown',
  listLimit = CRM_OPORTUNIDADES_LIST_LIMIT,
} = {}) {
  return deriveCrmLaunchpadKpis({ oportunidades, totalCount, countStatus, listLimit });
}
