export type CartPublic = {
  items: CartItemPublic[];
  totalPrice: string;
};

export interface CartItemPublic {
  id: string;
  quantity: number;
  product: ProductPublic;
}

export interface ProductPublic {
  id: string;
  name: string;
  isActive: boolean;
  price: string;
  image: string | null;
}
