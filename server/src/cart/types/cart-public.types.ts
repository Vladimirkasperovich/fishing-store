export type CartPublic = {
  items: {
    id: string;
    quantity: number;
    product: {
      id: string;
      name: string;
      isActive: boolean;
      price: string;
      image: string | null;
    };
  }[];
  totalPrice: string;
};
