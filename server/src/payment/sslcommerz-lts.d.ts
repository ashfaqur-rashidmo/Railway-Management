declare module 'sslcommerz-lts' {
  type InitData = Record<string, string | number>;

  type InitResponse = {
    GatewayPageURL?: string;
    [key: string]: unknown;
  };

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, live?: boolean);
    init(data: InitData): Promise<InitResponse>;
  }
}
