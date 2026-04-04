import { IsObject } from 'class-validator';

export class EvaluateFlowDto {
  @IsObject()
  payload: Record<string, unknown>;
}
