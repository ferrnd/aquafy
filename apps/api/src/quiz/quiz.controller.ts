import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { Docs } from '../common/docs.js';
import { dataOf } from '../common/schemas.js';
import { question, quizQuery } from './quiz.schemas.js';
import { QuizService } from './quiz.service.js';

@ApiTags('Learning')
@Controller('quiz')
export class QuizController {
  constructor(private readonly quiz: QuizService) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @Docs('A new round of questions generated from the catalogue', dataOf(z.array(question)))
  async questions(@Query({ schema: quizQuery }) { level, count }: z.output<typeof quizQuery>) {
    return { data: await this.quiz.questions(level, count) };
  }
}
