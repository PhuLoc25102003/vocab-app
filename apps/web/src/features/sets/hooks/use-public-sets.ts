import { useQuery } from '@tanstack/react-query';
import {
  listPublicSeries,
  listPublicSets,
  type PublicSeriesParams,
  type PublicSetListParams,
} from '../api';
import { setKeys } from '../query-keys';

export function usePublicSets(params: PublicSetListParams) {
  return useQuery({
    queryKey: setKeys.publicList(params),
    queryFn: () => listPublicSets(params),
  });
}

export function usePublicSeries(params: PublicSeriesParams) {
  return useQuery({
    queryKey: setKeys.publicSeries(params),
    queryFn: () => listPublicSeries(params),
  });
}
