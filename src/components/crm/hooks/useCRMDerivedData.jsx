import {
  CRM_OPORTUNIDADES_LIST_LIMIT,
  deriveCrmLaunchpadKpis,
} from '@/components/crm/crmLaunchpadKpis';

export { CRM_OPORTUNIDADES_LIST_LIMIT, deriveCrmLaunchpadKpis };

export default function useCRMDerivedData({
  oportunidades = [],
  totalCount = null,
  countStatus = 'unknown',
  listStatus = 'ok',
  listLimit = CRM_OPORTUNIDADES_LIST_LIMIT,
  listUpdatedAt = null,
  countUpdatedAt = null,
} = {}) {
  return deriveCrmLaunchpadKpis({
    oportunidades,
    totalCount,
    countStatus,
    listStatus,
    listLimit,
    listUpdatedAt,
    countUpdatedAt,
  });
}
