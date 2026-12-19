import { baseApi } from '@/integrations/rtk/baseApi';
import type {
  CustomerOrder,
  CustomerOrderListResponse,
  CustomerOrderStatus,
  CustomerOrderUpdate,
} from '@/integrations/shared';

export const customerOrdersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    listMyOrders: builder.query<
      CustomerOrderListResponse,
      { page?: number; limit?: number; status?: CustomerOrderStatus | ''; locale?: string }
    >({
      query: (params) => ({ url: '/me/orders', method: 'GET', params }),
      providesTags: (result) => [
        'Auth',
        { type: 'Orders', id: 'LIST' },
        ...(result?.data.map((order) => ({ type: 'Orders' as const, id: order.id })) ?? []),
      ],
    }),
    getMyOrder: builder.query<CustomerOrder, { id: string; locale?: string }>({
      query: ({ id, locale }) => ({
        url: `/me/orders/${encodeURIComponent(id)}`,
        method: 'GET',
        params: locale ? { locale } : undefined,
      }),
      providesTags: (_result, _error, { id }) => ['Auth', { type: 'Orders', id }],
    }),
    updateMyOrder: builder.mutation<
      { ok: true },
      { id: string; body: Partial<CustomerOrderUpdate> }
    >({
      query: ({ id, body }) => ({
        url: `/me/orders/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: 'Orders', id },
        { type: 'Orders', id: 'LIST' },
      ],
    }),
  }),
  overrideExisting: true,
});

export const {
  useListMyOrdersQuery,
  useGetMyOrderQuery,
  useUpdateMyOrderMutation,
} = customerOrdersApi;
