import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '../config/config.service.js';
import { Redis } from 'ioredis';
import { ChatOpenAI } from '@langchain/openai';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';

type LLMProvider = 'openai' | 'ollama' | 'llamacpp';

@Injectable()
export class LangChainService implements OnModuleInit {
  private llm: BaseChatModel | null = null;
  private redisClient: Redis;

  constructor(private configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    this.initializeLLM();
    this.redisClient = new Redis(this.configService.get('REDIS_URL'));
  }

  private initializeLLM(): void {
    const provider = (this.configService.get('LLM_PROVIDER', 'openai') as LLMProvider).toLowerCase();

    switch (provider) {
      case 'ollama':
        this.initializeOllama();
        break;
      case 'llamacpp':
        this.initializeLlamaCPP();
        break;
      case 'openai':
      default:
        this.initializeOpenAI();
        break;
    }
  }

  private initializeOpenAI(): void {
    const apiKey = this.configService.get('OPENAI_API_KEY');
    const baseUrl = this.configService.get('OPENAI_BASE_URL');

    if (apiKey && apiKey !== 'your_openai_api_key') {
      this.llm = new ChatOpenAI({
        apiKey,
        model: this.configService.get('OPENAI_MODEL', 'gpt-4-turbo'),
        temperature: parseFloat(this.configService.get('LLM_TEMPERATURE', '0.7')),
        configuration: baseUrl ? { baseURL: baseUrl } : undefined,
      });
    }
  }

  private initializeOllama(): void {
    const model = this.configService.get('OLLAMA_MODEL', 'qwen2:7b');
    const baseUrl = this.configService.get('OLLAMA_BASE_URL', 'http://localhost:11434');

    this.llm = new ChatOpenAI({
      apiKey: 'ollama',
      model,
      temperature: parseFloat(this.configService.get('LLM_TEMPERATURE', '0.7')),
      streaming: true,
      configuration: { baseURL: `${baseUrl}/v1` },
    });
  }

  private initializeLlamaCPP(): void {
    const modelPath = this.configService.get('LLAMA_CPP_MODEL_PATH');
    if (!modelPath) {
      return;
    }

    try {
      const { ChatLlamaCpp } = require('@langchain/community/chat_models/llama_cpp');
      this.llm = new ChatLlamaCpp({
        modelPath,
        temperature: parseFloat(this.configService.get('LLM_TEMPERATURE', '0.7')),
      });
    } catch {
    }
  }

  getLLM(): BaseChatModel | null {
    return this.llm;
  }

  isLLMConfigured(): boolean {
    return this.llm !== null;
  }

  getRedisClient(): Redis {
    return this.redisClient;
  }
}