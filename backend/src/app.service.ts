import { Injectable } from '@nestjs/common';
import { TransactionsService } from './transactions/transactions.service';

@Injectable()
export class AppService {
  constructor(private readonly transactionsService: TransactionsService) {}

  async getOverview() {
    return this.transactionsService.getSummary();
  }
}
