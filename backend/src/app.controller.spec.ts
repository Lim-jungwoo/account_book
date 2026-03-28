import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TransactionsService } from './transactions/transactions.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: TransactionsService,
          useValue: {
            getSummary: jest.fn().mockResolvedValue({
              metrics: {
                income: 0,
                expense: 0,
                balance: 0,
              },
            }),
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return overview data', async () => {
      await expect(appController.getOverview()).resolves.toEqual({
        metrics: {
          income: 0,
          expense: 0,
          balance: 0,
        },
      });
    });
  });
});
