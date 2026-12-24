import type { TransactionWithMeter } from "shared";

export type RootStackParamList = {
  Main: undefined;
  ClaimMeter: undefined;
  Buy: { meterId?: string } | undefined;
  Token: { transaction: TransactionWithMeter };
  Recharge: { token?: string } | undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Meters: undefined;
  History: undefined;
  Profile: undefined;
};
