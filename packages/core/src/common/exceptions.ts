import { HttpException, HttpStatus } from '@nestjs/common';

export class BusinessException extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.BAD_REQUEST) {
    super({ message, status }, status);
  }
}

export class UnauthorizedException extends HttpException {
  constructor(message: string = 'Unauthorized') {
    super({ message, status: HttpStatus.UNAUTHORIZED }, HttpStatus.UNAUTHORIZED);
  }
}

export class ForbiddenException extends HttpException {
  constructor(message: string = 'Forbidden') {
    super({ message, status: HttpStatus.FORBIDDEN }, HttpStatus.FORBIDDEN);
  }
}

export class NotFoundException extends HttpException {
  constructor(message: string = 'Not Found') {
    super({ message, status: HttpStatus.NOT_FOUND }, HttpStatus.NOT_FOUND);
  }
}

export class ValidationException extends HttpException {
  constructor(message: string, errors?: any[]) {
    super({ message, errors, status: HttpStatus.BAD_REQUEST }, HttpStatus.BAD_REQUEST);
  }
}
