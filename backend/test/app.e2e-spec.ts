import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';
import { TransactionsService } from '../src/transactions/transactions.service';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: TransactionsService,
          useValue: {
            getSummary: jest.fn().mockResolvedValue({
              month: '2026-03',
              metrics: {
                income: 1000000,
                expense: 300000,
                balance: 700000,
              },
            }),
          },
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect({
        month: '2026-03',
        metrics: {
          income: 1000000,
          expense: 300000,
          balance: 700000,
        },
      });
  });
});
