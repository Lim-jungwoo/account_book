import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { CreateFlowDto } from './dto/create-flow.dto';
import { EvaluateFlowDto } from './dto/evaluate-flow.dto';
import { FlowsService } from './flows.service';

@Controller('flows')
export class FlowsController {
  constructor(private readonly flowsService: FlowsService) {}

  @Get()
  findAll() {
    return this.flowsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.flowsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateFlowDto) {
    return this.flowsService.create(dto);
  }

  @Post(':id/evaluate')
  evaluate(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: EvaluateFlowDto,
  ) {
    return this.flowsService.evaluate(id, dto.payload);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.flowsService.remove(id);
  }
}
