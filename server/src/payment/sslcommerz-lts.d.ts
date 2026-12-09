declare module 'sslcommerz-lts' {
  type InitData = Record<string, string | number>;

  type InitResponse = {
    GatewayPageURL?: string;
    [key: string]: unknown;
  };

  type ValidateResponse = {
    status?: string;
    amount?: string;
    tran_id?: string;
    [key: string]: unknown;
  };

  export default class SSLCommerzPayment {
    constructor(storeId: string, storePassword: string, live?: boolean);
    init(data: InitData): Promise<InitResponse>;
    validate(data: { val_id: string }): Promise<ValidateResponse>;
  }
}
