import { TransactionTypes } from '../constants/transaction-types.enum';

export interface Transaction {
  id: string;
  userId?: string | number;
  date: string;
  description: string;
  amount: number;
  type: TransactionTypes;
}
