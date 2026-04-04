import { IsBoolean, IsObject, IsOptional, IsString } from 'class-validator';

export class CreateFlowDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsObject()
  ast: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
