export type CustomerOrderStatus = 'pending' | 'confirmed' | 'shipped' | 'completed' | 'cancelled';
export type CustomerPaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';

export type CustomerOrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  product_title: string | null;
  product_slug: string | null;
  image_url: string | null;
  quantity: number;
  unit_price: number | string;
  total_price: number | string;
};

export type CustomerOrder = {
  id: string;
  status: CustomerOrderStatus;
  total: number | string;
  payment_method: string | null;
  payment_status: CustomerPaymentStatus;
  shipping_name: string | null;
  shipping_phone: string | null;
  shipping_address: string | null;
  shipping_city: string | null;
  shipping_district: string | null;
  shipping_postal_code: string | null;
  shipping_country: string | null;
  shipping_carrier: string | null;
  shipping_tracking_no: string | null;
  shipped_at: string | null;
  created_at: string;
  updated_at: string;
  can_edit: boolean;
  items: CustomerOrderItem[];
};

export type CustomerOrderListResponse = {
  data: CustomerOrder[];
  total: number;
  page: number;
  limit: number;
};

export type CustomerOrderUpdate = Pick<
  CustomerOrder,
  | 'shipping_name'
  | 'shipping_phone'
  | 'shipping_address'
  | 'shipping_city'
  | 'shipping_district'
  | 'shipping_postal_code'
>;
