import { TransactionType } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class QueryTransactionsDto {
  @IsOptional()
  @IsString()
  month?: string;

  @IsOptional()
  @IsEnum(TransactionType)
  type?: TransactionType;
}
